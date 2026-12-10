// S-003: safe writes. An interrupted command leaves the old state or the new state, never a mix.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  applyTransaction,
  JournalError,
  LockHeldError,
  type Recovery,
  UnsafePathError,
  withProject,
} from "../../src/core/fsx.ts";
import { CRASHED, runNode } from "../helpers/cli.ts";
import { writeFiles } from "../helpers/fixtures.ts";
import { firstDifference, snapshot } from "../helpers/snapshot.ts";
import { sampleTx, seedFiles } from "../helpers/tx-sample.ts";

const child = fileURLToPath(new URL("../helpers/tx-child.ts", import.meta.url));
const JOURNAL = ".ckforge/local/journal.json";
const LOCK = ".ckforge/local/lock";

type T = { after(fn: () => void): void };

function seed(t: T): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "ckforge-fsx-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFiles(root, seedFiles);
  return root;
}

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const apply = (root: string) => withProject(root, "sample", () => applyTransaction(root, "sample", sampleTx));
const recoverNow = (root: string): Recovery | null => withProject(root, "next", (recovered) => recovered);

test("a transaction applies every change and leaves nothing of its own behind", (t) => {
  const root = seed(t);
  const changed = apply(root);
  assert.deepEqual(changed.sort(), [
    "fresh/deep/new.txt",
    "gone/remove.txt",
    "gone/sub/also.txt",
    "replace.txt",
    "tool.sh",
  ]);
  assert.equal(read(root, "replace.txt"), "new\n");
  assert.equal(read(root, "fresh/deep/new.txt"), "hello\n");
  assert.equal(read(root, "keep.txt"), "keep\n");
  assert.ok(!existsSync(join(root, "gone")), "emptied folders are pruned");
  assert.ok(!existsSync(join(root, ".ckforge")), "no journal, lock or state folder is left");
  const modes = snapshot(root);
  assert.match(modes.get("tool.sh") ?? "", /^file 755 /);
});

test("a replaced file keeps its mode", (t) => {
  const root = seed(t);
  writeFileSync(join(root, "replace.txt"), "old\n", { mode: 0o600 });
  rmSync(join(root, "replace.txt"));
  writeFileSync(join(root, "replace.txt"), "old\n", { mode: 0o600 });
  apply(root);
  assert.match(snapshot(root).get("replace.txt") ?? "", /^file 600 /);
});

test("applying the same changes again does nothing", (t) => {
  const root = seed(t);
  apply(root);
  const before = snapshot(root);
  assert.deepEqual(apply(root), []);
  assert.equal(firstDifference(before, snapshot(root)), null);
});

test("interrupted after any single write, the run recovers to the old state or the new state", (t) => {
  const done = seed(t);
  apply(done);
  const newState = snapshot(done);
  const seen = { old: 0, new: 0 };
  let steps = 0;

  for (let n = 0; n < 200; n += 1) {
    const root = seed(t);
    const oldState = snapshot(root);
    const result = runNode(child, [], root, { crashAfterWrites: n });
    if (result.status === 0) {
      assert.equal(firstDifference(newState, snapshot(root)), null, "an uninterrupted run reaches the new state");
      steps = n;
      break;
    }
    assert.equal(result.status, CRASHED, `crash after ${n} writes: ${result.stderr}`);

    // Before any recovery: a target path never shows a partial file.
    assert.ok(["old\n", "new\n"].includes(read(root, "replace.txt")), `replace.txt is whole after ${n} writes`);
    if (existsSync(join(root, "fresh/deep/new.txt"))) assert.equal(read(root, "fresh/deep/new.txt"), "hello\n");

    // The journal is on disk before the first change to the project's own files.
    const project = (s: ReturnType<typeof snapshot>) =>
      new Map([...s].filter(([path]) => !path.startsWith(".ckforge")));
    const touched = firstDifference(project(oldState), project(snapshot(root))) !== null;
    // After the commit point the files are in the new state and the journal is gone. Before it, a journal must exist.
    const committed = firstDifference(project(newState), project(snapshot(root))) === null;
    const midway = touched && !committed;
    if (midway) assert.ok(existsSync(join(root, JOURNAL)), `journal exists once files changed (after ${n} writes)`);

    const recovered = recoverNow(root);
    const after = snapshot(root);
    const isOld = firstDifference(oldState, after) === null;
    const isNew = firstDifference(newState, after) === null;
    assert.ok(
      isOld || isNew,
      `after ${n} writes: ${firstDifference(oldState, after)} / ${firstDifference(newState, after)}`,
    );
    if (midway) assert.equal(recovered?.command, "sample", "recovery says which command it rolled back");
    if (recovered) assert.deepEqual(recovered.conflicts, []);
    seen[isOld ? "old" : "new"] += 1;
  }

  assert.ok(steps > 10, `the sample run has many write steps (${steps})`);
  assert.ok(seen.old > 5, "most interruptions roll back to the old state");
  assert.ok(seen.new >= 1, "an interruption after the commit point keeps the new state");
});

test("recovery never overwrites a file the user changed after the interrupted run", (t) => {
  for (let n = 0; n < 200; n += 1) {
    const root = seed(t);
    const result = runNode(child, [], root, { crashAfterWrites: n });
    assert.equal(result.status, CRASHED, "the interesting crash point comes before the run completes");
    if (read(root, "replace.txt") !== "new\n") continue;

    writeFileSync(join(root, "replace.txt"), "mine\n");
    const recovered = recoverNow(root);
    assert.deepEqual(recovered?.conflicts, ["replace.txt"]);
    assert.equal(read(root, "replace.txt"), "mine\n", "the user's edit survives");
    assert.ok(!existsSync(join(root, "fresh")), "the rest is still rolled back");
    assert.equal(read(root, "gone/remove.txt"), "bye\n");
    return;
  }
  assert.fail("never saw replace.txt written before a crash");
});

test("a second operation is refused while the lock is held, and is told who holds it", (t) => {
  const root = seed(t);
  withProject(root, "init", () => {
    assert.throws(
      () => withProject(root, "uninstall", () => {}),
      (error: unknown) => {
        assert.ok(error instanceof LockHeldError);
        assert.equal(error.holder?.pid, process.pid);
        assert.match(error.message, /"init"/);
        assert.match(error.message, new RegExp(`process ${process.pid}`));
        return true;
      },
    );
    assert.ok(existsSync(join(root, LOCK)), "the first holder still has the lock");
  });
  assert.ok(!existsSync(join(root, ".ckforge")));
});

test("a lock left by a dead process is detected and cleared", (t) => {
  const root = seed(t);
  const dead = spawnSync(process.execPath, ["-e", ""]).pid;
  writeFiles(root, { [LOCK]: JSON.stringify({ pid: dead, command: "init", startedAt: "2026-01-01T00:00:00.000Z" }) });
  assert.equal(
    withProject(root, "doctor", () => "ran"),
    "ran",
  );
  assert.ok(!existsSync(join(root, ".ckforge")));
});

test("the lock is released when the command fails", (t) => {
  const root = seed(t);
  assert.throws(() =>
    withProject(root, "init", () => {
      throw new Error("boom");
    }),
  );
  assert.equal(
    withProject(root, "init", () => "ok"),
    "ok",
  );
  assert.ok(!existsSync(join(root, ".ckforge")));
});

test("paths that could leave the project are refused before anything is written", (t) => {
  const root = seed(t);
  symlinkSync(join(root, "keep.txt"), join(root, "link.txt"));
  mkdirSync(join(root, "real"));
  symlinkSync(join(root, "real"), join(root, "linkdir"));
  const before = snapshot(root);
  for (const path of ["../outside.txt", "/tmp/abs.txt", "a/../b.txt", "", "a//b.txt", "link.txt", "linkdir/file.txt"]) {
    assert.throws(
      () => withProject(root, "t", () => applyTransaction(root, "t", { writes: [{ path, content: "x" }] })),
      UnsafePathError,
      `path "${path}"`,
    );
  }
  assert.equal(firstDifference(before, snapshot(root)), null);
});

test("a transaction needs the lock", (t) => {
  const root = seed(t);
  assert.throws(() => applyTransaction(root, "t", sampleTx), /inside withProject/);
});

test("a damaged journal stops the command and is left for a person to look at", (t) => {
  const root = seed(t);
  writeFiles(root, { [JOURNAL]: "{ not json" });
  assert.throws(() => withProject(root, "init", () => {}), JournalError);
  assert.equal(read(root, JOURNAL), "{ not json");
});
