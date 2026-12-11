// S-025: `doggo-stack handoff` keeps a short note for the next session in the local state, which only the CLI writes.
// It holds what the files do not say: the step in progress, what was learned, and the first thing to do.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { HANDOFF_LIMIT, HANDOFF_PATH } from "../../src/core/handoff.ts";
import { runCli } from "../helpers/cli.ts";
import { git, makeRepo } from "../helpers/fixtures.ts";
import { installedRepo, read } from "../helpers/install.ts";
import { firstDifference, snapshot } from "../helpers/snapshot.ts";

const handoff = (root: string, ...args: string[]) => runCli(root, ["handoff", ...args]);
const NOTE = [
  "--step",
  "Half way through the retry in src/sync.ts:40, after the timeout case.",
  "--learned",
  "The API returns 429 with no Retry-After header, so the wait is ours to choose.",
  "--first",
  "Finish the backoff in src/sync.ts:40, then run the gate.",
];

test("AC-1: handoff keeps the note in .doggo-stack/local/HANDOFF.md, in three parts, out of git", (t) => {
  const root = installedRepo("node-agent", t);
  const result = handoff(root, ...NOTE);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(HANDOFF_PATH, ".doggo-stack/local/HANDOFF.md");
  const note = read(root, HANDOFF_PATH);
  assert.match(note, /^Handoff note from the last session, written \d{4}-\d{2}-\d{2}T[\d:.]+Z\.$/m);
  assert.match(note, /^In progress: Half way through the retry in src\/sync\.ts:40, after the timeout case\.$/m);
  assert.match(note, /^Learned: The API returns 429 with no Retry-After header, so the wait is ours to choose\.$/m);
  assert.match(note, /^First: Finish the backoff in src\/sync\.ts:40, then run the gate\.$/m);
  assert.match(
    result.stdout,
    /^Saved the handoff note in \.doggo-stack\/local\/HANDOFF\.md\. The next session's digest shows it once\.$/m,
  );
  assert.equal(git(root, "check-ignore", HANDOFF_PATH).trim(), HANDOFF_PATH, "git ignores it");

  // What was learned may be left out, when nothing was.
  const short = handoff(root, "--step", "Nothing half done.", "--first", "Start S-002.");
  assert.equal(short.status, 0, short.stderr);
  assert.doesNotMatch(read(root, HANDOFF_PATH), /^Learned:/m);
});

test("AC-1: the step and the first thing to do are needed, and anything else is a usage error that writes nothing", (t) => {
  const root = installedRepo("node-agent", t);
  const before = snapshot(root);
  for (const args of [
    [],
    ["--step", "Half done."],
    ["--first", "Run the gate."],
    ["--step", "", "--first", "Run the gate."],
    [...NOTE, "--when", "now"],
    [...NOTE, "extra words"],
    [...NOTE, "--step", "Twice."],
  ]) {
    const result = handoff(root, ...args);
    assert.equal(result.status, 2, `${JSON.stringify(args)}: ${result.stdout}`);
    assert.match(result.stderr, /^doggo-stack handoff: /);
  }
  assert.equal(firstDifference(before, snapshot(root)), null);
});

test("AC-2: a note over the size limit is refused, and a second note replaces the first", (t) => {
  const root = installedRepo("node-agent", t);
  const long = handoff(root, "--step", "x".repeat(HANDOFF_LIMIT), "--first", "Run the gate.");
  assert.equal(long.status, 2);
  assert.match(
    long.stderr,
    new RegExp(
      `the note is \\d+ characters, over its limit of ${HANDOFF_LIMIT}\\. Point to files rather than copy them`,
    ),
  );
  assert.ok(!existsSync(join(root, HANDOFF_PATH)));

  assert.equal(handoff(root, ...NOTE).status, 0);
  const second = handoff(root, "--step", "All done.", "--first", "Start S-002.");
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /It replaces the earlier note\./);
  const note = read(root, HANDOFF_PATH);
  assert.match(note, /^In progress: All done\.$/m);
  assert.doesNotMatch(note, /retry/);
});

test("uninstall takes the note out with the rest of the local records", (t) => {
  const root = installedRepo("node-agent", t);
  assert.equal(handoff(root, ...NOTE).status, 0);
  assert.equal(runCli(root, ["uninstall", "--yes"]).status, 0);
  assert.ok(!existsSync(join(root, ".doggo-stack")));
});

test("handoff where DOGGO Stack is not set up says so and writes nothing", (t) => {
  const root = makeRepo("node-agent", t);
  const before = snapshot(root);
  const result = handoff(root, ...NOTE);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /DOGGO Stack is not set up in this project/);
  assert.equal(firstDifference(before, snapshot(root)), null);
});
