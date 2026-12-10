// Safe changes to a project's files (TD-39).
//
// Every change CKForge makes goes through a transaction:
//   1. One writer at a time: a lock file names the process that holds it.
//   2. Recover first: an unfinished journal from an earlier run is rolled back before anything else.
//   3. Write ahead: the journal records every step, with the content before and after, before the first change.
//   4. Atomic files: each file is written to a temporary name and renamed into place.
//   5. Commit: deleting the journal is the single point where the operation becomes final.
//
// So an interrupted run leaves the old state or the new state, never a mix.
// Only synchronous file calls are used, which keeps the order of changes exact.
import { randomBytes } from "node:crypto";
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

const STATE_DIR = ".ckforge";
const LOCAL_DIR = ".ckforge/local";
const JOURNAL = ".ckforge/local/journal.json";
const LOCK = ".ckforge/local/lock";

// Paths are relative to the project root and use forward slashes.
export interface FileChange {
  path: string;
  content: string | Uint8Array;
  // Permission bits. Defaults to the file's current mode, or 0o644 for a new file.
  mode?: number;
}

export interface Transaction {
  writes?: FileChange[];
  removes?: string[];
  // Folders to remove afterwards if they are empty.
  pruneDirs?: string[];
}

export interface Recovery {
  // The command that was interrupted.
  command: string;
  startedAt: string;
  // Files that were left alone because they changed after the interrupted run.
  conflicts: string[];
}

export interface LockHolder {
  pid: number;
  command: string;
  startedAt: string;
}

export class LockHeldError extends Error {
  readonly holder: LockHolder | null;
  constructor(holder: LockHolder | null) {
    super(
      holder
        ? `Another ckforge command is running here: "${holder.command}", process ${holder.pid}, started ${holder.startedAt}. Wait for it to finish.`
        : "Another ckforge command is starting here. Try again in a moment.",
    );
    this.name = "LockHeldError";
    this.holder = holder;
  }
}

export class UnsafePathError extends Error {
  readonly why: string;
  constructor(path: string, why: string) {
    super(`Refusing to touch "${path}": ${why}.`);
    this.name = "UnsafePathError";
    this.why = why;
  }
}

export class JournalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JournalError";
  }
}

interface FileState {
  // Base64, so that any content survives the trip through JSON.
  data: string;
  mode: number;
}

type Step =
  | { kind: "mkdir"; path: string }
  | { kind: "write"; path: string; before: FileState | null; after: FileState }
  | { kind: "remove"; path: string; before: FileState }
  | { kind: "rmdir"; path: string };

interface Journal {
  schema: 1;
  id: string;
  command: string;
  startedAt: string;
  steps: Step[];
}

// ---------------------------------------------------------------- paths

function segments(path: string): string[] {
  return path.split("/");
}

// Resolves a project relative path, and refuses anything that could reach outside the project.
function resolve(root: string, path: string): string {
  const parts = segments(path);
  if (
    path === "" ||
    path.startsWith("/") ||
    path.includes("\\") ||
    parts.some((p) => p === "" || p === "." || p === "..")
  ) {
    throw new UnsafePathError(path, "it is not a plain path inside the project");
  }
  // A link anywhere on the way would let a write land somewhere else.
  let current = root;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (stat?.isSymbolicLink()) throw new UnsafePathError(path, "it goes through a symbolic link");
    // A file where a folder is needed. Looking further would fail, and nothing may be written under it.
    if (stat && !stat.isDirectory() && index < parts.length - 1)
      throw new UnsafePathError(path, "a file is in the way of one of its folders");
  }
  return current;
}

function isEmptyDir(abs: string): boolean {
  const stat = lstatSync(abs, { throwIfNoEntry: false });
  return stat?.isDirectory() === true && readdirSync(abs).length === 0;
}

function removeDirIfEmpty(abs: string): void {
  if (isEmptyDir(abs)) rmdirSync(abs);
}

// ---------------------------------------------------------------- file states

function readState(root: string, path: string): FileState | null {
  const abs = resolve(root, path);
  const stat = lstatSync(abs, { throwIfNoEntry: false });
  if (!stat) return null;
  if (!stat.isFile()) throw new UnsafePathError(path, "it is not a regular file");
  return { data: readFileSync(abs).toString("base64"), mode: stat.mode & 0o777 };
}

// What is at a project path now, for planning. Null when nothing is there. Never writes.
// Throws UnsafePathError for a path CKForge will not touch: a link, a folder, or anything reached through a link.
export function readProjectFile(root: string, path: string): { content: Buffer; mode: number } | null {
  const state = readState(root, path);
  return state ? { content: Buffer.from(state.data, "base64"), mode: state.mode } : null;
}

const tmpName = (abs: string, id: string) => `${abs}.ckf-${id}.tmp`;

// Writes a file so that its path only ever shows the old content or the new content.
function writeAtomic(abs: string, state: FileState, id: string): void {
  const tmp = tmpName(abs, id);
  writeFileSync(tmp, Buffer.from(state.data, "base64"), { flush: true });
  chmodSync(tmp, state.mode);
  renameSync(tmp, abs);
}

function removeTmp(abs: string, id: string): void {
  const tmp = tmpName(abs, id);
  if (existsSync(tmp)) unlinkSync(tmp);
}

// ---------------------------------------------------------------- the lock

const held = new Set<string>();

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM means the process exists and belongs to someone else.
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

function readLock(abs: string): LockHolder | null {
  try {
    const holder = JSON.parse(readFileSync(abs, "utf8")) as LockHolder;
    return Number.isInteger(holder.pid) ? holder : null;
  } catch {
    return null;
  }
}

function acquire(root: string, command: string): void {
  const abs = join(root, LOCK);
  const mine: LockHolder = { pid: process.pid, command, startedAt: new Date().toISOString() };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      writeFileSync(abs, JSON.stringify(mine), { flag: "wx" });
      held.add(root);
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    const holder = readLock(abs);
    if (holder && isAlive(holder.pid)) throw new LockHeldError(holder);
    // An unreadable lock that is only moments old may belong to a process that is still writing it.
    const age = Date.now() - (statSync(abs, { throwIfNoEntry: false })?.mtimeMs ?? 0);
    if (!holder && age < 2000) throw new LockHeldError(null);
    // Otherwise it was left by a process that died. Clear it and try once more.
    if (existsSync(abs)) unlinkSync(abs);
  }
  throw new LockHeldError(null);
}

function release(root: string): void {
  held.delete(root);
  const abs = join(root, LOCK);
  if (existsSync(abs)) unlinkSync(abs);
}

// Removes what an interrupted run can leave behind in the state folder, and the folders themselves when empty.
function tidy(root: string): void {
  const journalTmp = join(root, `${JOURNAL}.tmp`);
  if (existsSync(journalTmp)) unlinkSync(journalTmp);
  removeDirIfEmpty(join(root, LOCAL_DIR));
  removeDirIfEmpty(join(root, STATE_DIR));
}

// Runs one command against a project: takes the lock, recovers any interrupted run, then calls `fn`.
// `fn` receives a report when something was recovered, so the command can tell the user.
export function withProject<T>(root: string, command: string, fn: (recovered: Recovery | null) => T): T {
  resolve(root, LOCAL_DIR); // refuses a state folder that is a symbolic link
  mkdirSync(join(root, LOCAL_DIR), { recursive: true });
  try {
    acquire(root, command);
  } catch (error) {
    // A folder made only for this attempt must not be left behind. A held lock keeps it in use.
    if (!(error instanceof LockHeldError)) tidy(root);
    throw error;
  }
  try {
    return fn(recover(root));
  } finally {
    release(root);
    tidy(root);
  }
}

// ---------------------------------------------------------------- the journal

function readJournal(root: string): Journal | null {
  const abs = join(root, JOURNAL);
  if (!existsSync(abs)) return null;
  try {
    const journal = JSON.parse(readFileSync(abs, "utf8")) as Journal;
    if (journal.schema !== 1 || !Array.isArray(journal.steps)) throw new Error("unknown shape");
    return journal;
  } catch (error) {
    throw new JournalError(
      `The recovery journal at ${JOURNAL} cannot be read (${(error as Error).message}). ` +
        "It is written in one piece, so something else changed it. Nothing was touched. Restore the file or remove it by hand.",
    );
  }
}

function writeJournal(root: string, journal: Journal): void {
  const abs = join(root, JOURNAL);
  writeFileSync(`${abs}.tmp`, JSON.stringify(journal), { flush: true });
  renameSync(`${abs}.tmp`, abs);
}

// Turns the wanted changes into ordered steps, and records what is on disk now so each step can be undone.
function plan(root: string, tx: Transaction): Step[] {
  const steps: Step[] = [];
  const writes: Step[] = [];
  const missingDirs = new Set<string>();

  for (const change of tx.writes ?? []) {
    const before = readState(root, change.path);
    const data = Buffer.from(change.content).toString("base64");
    const after: FileState = { data, mode: change.mode ?? before?.mode ?? 0o644 };
    if (before && before.data === after.data && before.mode === after.mode) continue; // already as wanted
    writes.push({ kind: "write", path: change.path, before, after });
    const parts = segments(change.path);
    for (let depth = 1; depth < parts.length; depth += 1) {
      const dir = parts.slice(0, depth).join("/");
      if (!existsSync(join(root, dir))) missingDirs.add(dir);
    }
  }

  // Parents before children.
  for (const dir of [...missingDirs].sort((a, b) => segments(a).length - segments(b).length || a.localeCompare(b))) {
    steps.push({ kind: "mkdir", path: dir });
  }
  steps.push(...writes);

  for (const path of tx.removes ?? []) {
    const before = readState(root, path);
    if (before) steps.push({ kind: "remove", path, before });
  }

  // Children before parents.
  const prune = [...new Set(tx.pruneDirs ?? [])].sort(
    (a, b) => segments(b).length - segments(a).length || a.localeCompare(b),
  );
  for (const dir of prune) {
    // Only a folder that exists now can be removed, and only such a folder is put back on undo.
    if (existsSync(resolve(root, dir))) steps.push({ kind: "rmdir", path: dir });
  }

  // With no file to write or remove, and no folder that is already empty, there is nothing to do.
  const changesFiles = steps.some((s) => s.kind === "write" || s.kind === "remove");
  const prunesNow = steps.some((s) => s.kind === "rmdir" && isEmptyDir(join(root, s.path)));
  return changesFiles || prunesNow ? steps : [];
}

function applyStep(root: string, step: Step, id: string): void {
  const abs = join(root, step.path);
  if (step.kind === "mkdir") mkdirSync(abs);
  else if (step.kind === "write") writeAtomic(abs, step.after, id);
  else if (step.kind === "remove") unlinkSync(abs);
  else removeDirIfEmpty(abs);
}

// Undoes one step. Safe to repeat, and safe whether or not the step was ever applied.
// A file is restored only if it still holds what the interrupted run wrote: a later edit by the user is never overwritten.
function undoStep(root: string, step: Step, id: string, conflicts: string[]): void {
  const abs = join(root, step.path);
  if (step.kind === "mkdir") {
    removeDirIfEmpty(abs);
    return;
  }
  if (step.kind === "rmdir") {
    if (!existsSync(abs)) mkdirSync(abs, { recursive: true });
    return;
  }
  removeTmp(abs, id);
  const current = readState(root, step.path);
  if (step.kind === "write") {
    if (current?.data === step.before?.data) return; // never applied, or already undone
    if (current?.data !== step.after.data) {
      conflicts.push(step.path);
      return;
    }
    if (step.before) writeAtomic(abs, step.before, id);
    else unlinkSync(abs);
    return;
  }
  // A removed file comes back, unless something else is there now.
  if (current === null) {
    mkdirSync(dirname(abs), { recursive: true });
    writeAtomic(abs, step.before, id);
  } else if (current.data !== step.before.data) conflicts.push(step.path);
}

// Says whether a run was cut short here and left something behind, without touching anything. Null when not.
// What is left is either a journal, which means changes to undo, or only the lock or the state folder
// of a process that is gone, which means tidying and nothing more. `withProject` puts both right.
export function pendingRecovery(root: string): { command: string; startedAt: string } | null {
  const unknown = { command: "unknown", startedAt: "unknown" };
  if (existsSync(join(root, JOURNAL))) {
    try {
      const journal = JSON.parse(readFileSync(join(root, JOURNAL), "utf8")) as Partial<Journal>;
      return { command: String(journal.command ?? "unknown"), startedAt: String(journal.startedAt ?? "unknown") };
    } catch {
      return unknown;
    }
  }
  const lock = join(root, LOCK);
  if (existsSync(lock)) {
    const holder = readLock(lock);
    // A lock held by a live process is a command at work, not something left behind.
    if (holder && isAlive(holder.pid)) return null;
    return holder ? { command: holder.command, startedAt: holder.startedAt } : unknown;
  }
  // Both state folders are removed at the end of every command once they are empty. Empty and still here, they were left.
  const local = join(root, LOCAL_DIR);
  const stat = lstatSync(local, { throwIfNoEntry: false });
  if (stat?.isDirectory() && readdirSync(local).every((name) => name === "journal.json.tmp")) return unknown;
  if (isEmptyDir(join(root, STATE_DIR))) return unknown;
  return null;
}

// Rolls back an interrupted run, if there is one. The caller must hold the lock.
export function recover(root: string): Recovery | null {
  const journal = readJournal(root);
  if (!journal) return null;
  const conflicts: string[] = [];
  for (const step of [...journal.steps].reverse()) undoStep(root, step, journal.id, conflicts);
  unlinkSync(join(root, JOURNAL));
  return { command: journal.command, startedAt: journal.startedAt, conflicts };
}

// Applies a set of changes as one unit. The caller must be inside `withProject`.
// Returns the paths that were changed. An empty list means the files were already as wanted.
export function applyTransaction(root: string, command: string, tx: Transaction): string[] {
  if (!held.has(root)) throw new Error("applyTransaction must be called inside withProject");
  const steps = plan(root, tx);
  if (steps.length === 0) return [];
  const journal: Journal = {
    schema: 1,
    id: randomBytes(4).toString("hex"),
    command,
    startedAt: new Date().toISOString(),
    steps,
  };
  writeJournal(root, journal);
  for (const step of steps) applyStep(root, step, journal.id);
  // The commit point. Before this line a crash rolls everything back. After it the change is final.
  unlinkSync(join(root, JOURNAL));
  return steps.filter((s) => s.kind === "write" || s.kind === "remove").map((s) => s.path);
}
