// The install plan: for every file and entry this version ships, what would happen to it in this project.
// Planning only reads. The result holds the changes to make and the manifest that would describe them,
// so the same plan can be shown, confirmed and then applied as one unit.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { TaggedOp } from "./adapter.ts";
import { type FileChange, readProjectFile, type Transaction, UnsafePathError } from "./fsx.ts";
import { hashContent } from "./hash.ts";
import {
  type Entry,
  fileEntry,
  type Manifest,
  type MergedPartInput,
  mergedEntry,
  newManifest,
  serializeManifest,
} from "./manifest.ts";
import { merge, unmerge } from "./merge.ts";

export type Action =
  // The file is not there and will be written.
  | "create"
  // The user's file gains one entry.
  | "merge"
  // Already there with CKForge's content, and not yet on record. It is recorded and not rewritten.
  | "adopt"
  // On record and as it should be. Nothing to do.
  | "keep"
  // Left as it is, with the reason in the note.
  | "skip"
  // A file of the user's is at a path CKForge needs. Nothing at all is written while one of these stands.
  | "collision"
  // Only when rebuilding a record: this part of the install is not there.
  | "absent";

export interface PlanItem {
  action: Action;
  path: string;
  class: "managed" | "seeded" | "merged";
  adapter: string;
  note: string;
}

export interface Plan {
  // One item per operation, in the order the operations were given.
  items: PlanItem[];
  tx: Transaction;
  // The record of the install as it will be once `tx` is applied.
  manifest: Manifest;
  collisions: PlanItem[];
  // False when the files and the record are already as wanted.
  changes: boolean;
}

// The state folder is made and removed by the lock itself, so it is never listed as a folder the install made.
const STATE_DIR = ".ckforge";

const keyOf = (adapter: string, path: string) => `${adapter}\n${path}`;

function ancestors(path: string): string[] {
  const parts = path.split("/");
  return parts.slice(0, -1).map((_, index) => parts.slice(0, index + 1).join("/"));
}

// A file that takes entries, as it is now and as it will be.
interface Target {
  original: string | null;
  text: string | null;
  // Set when the file must not be touched, with the reason.
  unsafe: string | null;
}

function openTarget(root: string, path: string): Target {
  try {
    const file = readProjectFile(root, path);
    if (!file) return { original: null, text: null, unsafe: null };
    const text = file.content.toString("utf8");
    // Writing back text that was not read exactly would damage the file.
    if (!Buffer.from(text, "utf8").equals(file.content))
      return { original: null, text: null, unsafe: "it is not text" };
    return { original: text, text, unsafe: null };
  } catch (error) {
    if (error instanceof UnsafePathError) return { original: null, text: null, unsafe: error.why };
    throw error;
  }
}

// True when taking the given parts out of the text leaves nothing: the file holds only what CKForge added.
function holdsOnlyOurs(text: string | null, parts: MergedPartInput[]): boolean {
  let rest = text;
  for (const part of [...parts].reverse()) {
    if (rest === null) return false;
    const result = unmerge(rest, part.op, { created: true });
    if (result.status !== "removed") return false;
    rest = result.text;
  }
  return rest === null;
}

// `mode` "rebuild" works out the record of an install that is already there, and plans no change (TD-39, item 5).
export function planInstall(
  root: string,
  ops: TaggedOp[],
  current: Manifest | null,
  mode: "install" | "rebuild" = "install",
): Plan {
  const install = mode === "install";
  const recorded = new Map((current?.entries ?? []).map((entry) => [keyOf(entry.adapter, entry.path), entry]));
  const items: PlanItem[] = [];
  const writes: FileChange[] = [];
  const entries = new Map<string, Entry>();
  const dirs = new Set(current?.dirs ?? []);

  // Folders that will be made for a new file. For a file found in place, which folders were made is not known,
  // so all of them are listed: uninstall only ever removes a folder that is empty.
  const noteDirs = (path: string, all: boolean) => {
    for (const dir of ancestors(path)) {
      if (dir !== STATE_DIR && (all || !existsSync(join(root, dir)))) dirs.add(dir);
    }
  };

  const targets = new Map<string, Target>();
  interface Draft {
    path: string;
    adapter: string;
    parts: MergedPartInput[];
    added: boolean;
    adopted: boolean;
  }
  const drafts = new Map<string, Draft>();

  for (const op of ops) {
    const key = keyOf(op.adapter, op.path);
    const before = recorded.get(key);

    if (op.kind === "file") {
      const item = (action: Action, note: string) =>
        items.push({ action, path: op.path, class: op.class, adapter: op.adapter, note });
      const record = before && before.class !== "merged" ? before : undefined;
      const fresh = fileEntry(op.path, op.class, op.adapter, op.content);
      const write = () => {
        writes.push({ path: op.path, content: op.content, ...(op.mode === undefined ? {} : { mode: op.mode }) });
        noteDirs(op.path, false);
        entries.set(key, fresh);
      };

      let disk: { content: Buffer } | null;
      try {
        disk = readProjectFile(root, op.path);
      } catch (error) {
        if (!(error instanceof UnsafePathError)) throw error;
        if (record) entries.set(key, record);
        item(record ? "skip" : "collision", `${error.why}; not touched`);
        continue;
      }

      if (!disk) {
        if (install) {
          write();
          item("create", op.note);
        } else item("absent", "not there");
        continue;
      }
      const onDisk = hashContent(disk.content);
      if (onDisk === fresh.hash) {
        entries.set(key, record ?? fresh);
        if (!record) noteDirs(op.path, true);
        item(record ? "keep" : "adopt", record ? "already in place" : "already here with CKForge's content");
      } else if (op.class === "seeded" && (install || record)) {
        // Whatever is here is the project's. It is recorded with the hash of what CKForge would have written,
        // so it is known to be edited and uninstall keeps it.
        entries.set(key, record ?? fresh);
        if (!record) noteDirs(op.path, true);
        item(record ? "keep" : "skip", record ? "yours; left as it is" : "already here and yours; left as it is");
      } else if (record && onDisk === record.hash) {
        if (install) {
          write();
          item("create", "replaces CKForge's own earlier copy, which you had not changed");
        } else {
          entries.set(key, record);
          item("keep", "already in place");
        }
      } else if (record) {
        entries.set(key, record);
        item("skip", "you changed this file; it is kept as yours");
      } else if (install) item("collision", "a file of yours is already at this path");
      // Rebuilding a lost record: content that is not what CKForge ships is never taken for CKForge's (TD-39).
      else item("collision", "not CKForge's content, so it is treated as yours");
      continue;
    }

    // An entry merged into a file that belongs to the user.
    const item = (action: Action, note: string) =>
      items.push({ action, path: op.path, class: "merged", adapter: op.adapter, note });
    const target = targets.get(op.path) ?? openTarget(root, op.path);
    targets.set(op.path, target);
    const draft = drafts.get(key) ?? { path: op.path, adapter: op.adapter, parts: [], added: false, adopted: false };
    drafts.set(key, draft);
    const known = before?.class === "merged" ? before.parts.find((part) => part.id === op.id) : undefined;
    const keepRecord = () => {
      if (known) draft.parts.push(known);
    };

    if (target.unsafe) {
      keepRecord();
      item("skip", `${target.unsafe}; not touched`);
      continue;
    }
    const result = merge(target.text, op.op);
    if (result.status === "added") {
      if (!install) {
        item("absent", "CKForge's entry is not in it");
        continue;
      }
      target.text = result.text;
      draft.parts.push({ id: op.id, op: op.op, text: result.added, replaced: result.replaced, depth: result.depth });
      draft.added = true;
      if (target.original === null) item("create", `a new file with ${op.note}`);
      else item("merge", `adds ${op.note}`);
    } else if (result.status === "present") {
      if (known) {
        keepRecord();
        item("keep", "already in place");
      } else {
        // The entry is there and nothing says what exactly was written. It is recorded by what identifies it.
        draft.parts.push({ id: op.id, op: op.op, text: "", replaced: "", depth: null });
        draft.adopted = true;
        item("adopt", "CKForge's entry is already in it");
      }
    } else if (result.status === "modified") {
      keepRecord();
      item("skip", "CKForge's entry in it was changed; left as it is");
    } else {
      keepRecord();
      item("skip", `${result.why}; not touched`);
    }
  }

  for (const [key, draft] of drafts) {
    if (draft.parts.length === 0) continue;
    const target = targets.get(draft.path);
    const before = recorded.get(key);
    let created = false;
    if (before?.class === "merged") created = before.created;
    else if (target?.original === null) created = true;
    else if (draft.adopted && !draft.added) created = holdsOnlyOurs(target?.text ?? null, draft.parts);
    if (draft.adopted) noteDirs(draft.path, true);
    entries.set(key, mergedEntry(draft.path, draft.adapter, created, draft.parts));
  }
  for (const [path, target] of targets) {
    if (target.unsafe || target.text === null || target.text === target.original) continue;
    writes.push({ path, content: target.text });
    noteDirs(path, false);
  }

  // What is on record and was not part of this plan stays on record.
  const planned = new Set(ops.map((op) => keyOf(op.adapter, op.path)));
  for (const [key, entry] of recorded) if (!planned.has(key)) entries.set(key, entry);

  const manifest = newManifest([...entries.values()], [...dirs]);
  const sameRecord = current !== null && serializeManifest(current) === serializeManifest(manifest);
  return {
    items,
    tx: { writes },
    manifest,
    collisions: items.filter((entry) => entry.action === "collision"),
    changes: writes.length > 0 || !sameRecord,
  };
}
