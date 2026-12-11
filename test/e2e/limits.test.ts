// S-017: the limits of an armed run, counted by the CLI from its own records (TD-35 item 2). The fix attempt, stall,
// gate run and changed file limits block the story for a person to look; the time limit ends the run. Each is
// tested with a counter the test controls: a check whose output the test writes, or the time the loop was armed.
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { checkpointPath } from "../../src/core/evidence.ts";
import { runCli } from "../helpers/cli.ts";
import { writeFiles } from "../helpers/fixtures.ts";
import { gate, gateCli, ran } from "../helpers/gates.ts";
import { arm, editLoop, loopFile, loopProject, minutesAgo, nextJson, ok, pause, says } from "../helpers/loop.ts";
import { firstDifference, snapshot } from "../helpers/snapshot.ts";
import { checkpointFile } from "../helpers/stories.ts";

const blockerOf = (root: string) =>
  (checkpointFile(root) as { blocked: { reason: string; do: string } | null }).blocked;
const endedOf = (root: string) => (loopFile(root) as { ended: { why: string; reason: string } | null }).ended;

// A gate run that fails, as the test expects, and its output.
function fails(root: string) {
  const result = gateCli(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  return result.stdout;
}

test("AC-2: fix attempts are counted for each failed gate, and past loop.maxFixAttempts the story is Blocked", async (t) => {
  const root = await loopProject(t, { loop: { maxFixAttempts: 1 } });
  ok(arm(root));
  says(root, "lint", "fail: the first try");
  assert.doesNotMatch(fails(root), /limit/);
  assert.deepEqual(loopFile(root)?.failing, { lint: 1 });
  assert.equal(nextJson(root).action, "fix");
  assert.equal(blockerOf(root), null);

  // The one fix attempt did not work, with a failure of its own.
  says(root, "lint", "fail: the second try, which fails elsewhere");
  const output = fails(root);
  const reason = "lint has failed 2 gate runs in a row on S-001, after 1 fix attempt, and loop.maxFixAttempts is 1.";
  assert.ok(
    output.includes(
      `A limit of the loop was reached. ${reason} The run has ended, and S-001 is blocked for a person to look. Disarm the loop with "doggo-stack loop pause".`,
    ),
    output,
  );
  assert.deepEqual(blockerOf(root), {
    reason: `A limit of the loop was reached. ${reason}`,
    do: "Look at the failure and the fixes tried, then fix the cause, or give the agent what it lacks.",
    at: (checkpointFile(root) as { blocked: { at: string } }).blocked.at,
  });
  assert.deepEqual(endedOf(root)?.why, "fix-attempts");
  const stop = nextJson(root);
  assert.equal(stop.action, "stop");
  assert.equal(stop.story, "S-001");
  assert.equal(stop.reason, `The loop's run has reached a limit. ${reason}`);

  // The gate does not run again while the run has ended.
  const runs = ran(root).length;
  const again = gateCli(root);
  assert.equal(again.status, 1);
  assert.match(again.stderr, /^doggo-stack gate: the loop's run has ended\. lint has failed 2 gate runs in a row/);
  assert.match(again.stderr, /S-001 is blocked for a person to look\. Once that is done, a person unblocks it/);
  assert.equal(ran(root).length, runs);

  // Pausing keeps the blocker: only a person clears it.
  assert.match(ok(pause(root)).stdout, /S-001 is blocked for a person to look\./);
  assert.ok(blockerOf(root));
  assert.equal(nextJson(root).action, "unblock");
});

test("S-024 AC-3: next tells the fix how many attempts the run has left, from loop.maxFixAttempts", async (t) => {
  // With no loop armed nothing counts the attempts, and next says so.
  const alone = await loopProject(t, { loop: { maxFixAttempts: 2 } });
  ok(runCli(alone, ["story", "start", "S-001"]));
  says(alone, "lint", "fail: with no loop");
  fails(alone);
  assert.equal(nextJson(alone).action, "fix");
  assert.match(String(nextJson(alone).do), /No loop is armed, so nothing counts the fix attempts\.$/);

  const root = await loopProject(t, { loop: { maxFixAttempts: 2 } });
  ok(arm(root));
  says(root, "lint", "fail: the first try");
  fails(root);
  assert.match(String(nextJson(root).do), /This run allows 2 more fix attempts, by loop\.maxFixAttempts\.$/);
  says(root, "lint", "fail: the second try");
  fails(root);
  assert.match(String(nextJson(root).do), /This run allows 1 more fix attempt, by loop\.maxFixAttempts\.$/);
  says(root, "lint", "fail: the third try");
  fails(root);
  assert.equal(nextJson(root).action, "stop");
});

test("AC-2: a pass in between starts the count again, and each check is counted on its own", async (t) => {
  const root = await loopProject(t, { loop: { maxFixAttempts: 1 } });
  ok(arm(root));
  says(root, "lint", "fail: one");
  fails(root);
  says(root, "lint", "ok");
  ok(gateCli(root));
  assert.deepEqual(loopFile(root)?.failing, {});
  says(root, "lint", "fail: two");
  fails(root);
  // lint is fixed, and test fails next: a check that failed for the first time, not a second try at lint.
  says(root, "lint", "ok");
  says(root, "test", "fail: test, the first time");
  assert.doesNotMatch(fails(root), /limit/);
  assert.deepEqual(loopFile(root)?.failing, { test: 1 });
  assert.equal(blockerOf(root), null);
  assert.equal(endedOf(root), null);
  says(root, "test", "fail: test, the second time");
  assert.match(fails(root), /test has failed 2 gate runs in a row on S-001, after 1 fix attempt/);
  assert.ok(blockerOf(root));
});

test("AC-2: with no fix attempts allowed, the first failure blocks the story", async (t) => {
  const root = await loopProject(t, { loop: { maxFixAttempts: 0 } });
  ok(arm(root));
  says(root, "lint", "fail");
  assert.match(fails(root), /lint has failed 1 gate run in a row on S-001, after 0 fix attempts/);
  assert.ok(blockerOf(root));
});

test("AC-2: the same failure twice with no progress between blocks the story, whatever the setting", async (t) => {
  const root = await loopProject(t, { loop: { maxFixAttempts: 5 } });
  ok(arm(root));
  says(root, "lint", "fail: took 12 ms, 3 errors");
  fails(root);
  assert.equal(blockerOf(root), null);
  // A time or a count in the output does not make it a new failure.
  says(root, "lint", "fail: took 15 ms, 3 errors");
  const output = fails(root);
  const reason = "lint failed twice in a row on S-001 with the same failure, so the fix in between made no progress.";
  assert.ok(output.includes(`A limit of the loop was reached. ${reason}`), output);
  assert.equal(blockerOf(root)?.reason, `A limit of the loop was reached. ${reason}`);
  assert.equal(endedOf(root)?.why, "stall");
});

test("AC-2: a different failure is progress, and does not stall the run", async (t) => {
  const root = await loopProject(t, { loop: { maxFixAttempts: 5 } });
  ok(arm(root));
  for (const text of ["fail: no such file", "fail: wrong type", "fail: off by one"]) {
    says(root, "lint", text);
    assert.doesNotMatch(fails(root), /limit/);
  }
  assert.deepEqual(loopFile(root)?.failing, { lint: 3 });
  assert.equal(blockerOf(root), null);
});

test("AC-3: reaching the time limit ends the run, and does not block the story", async (t) => {
  const root = await loopProject(t, { loop: { maxMinutes: 30 } });
  ok(arm(root));
  editLoop(root, (record) => {
    record.armedAt = minutesAgo(29);
  });
  assert.notEqual(nextJson(root).action, "stop");
  editLoop(root, (record) => {
    record.armedAt = minutesAgo(31);
  });
  const stop = nextJson(root);
  assert.equal(stop.action, "stop");
  assert.match(
    stop.reason as string,
    /The run has gone on for 31 minutes since it was armed, and loop\.maxMinutes is 30\./,
  );
  // next only reads: the end is recorded by the next command that would do the story's work.
  assert.equal(endedOf(root), null);
  const gate = gateCli(root);
  assert.equal(gate.status, 1);
  assert.match(gate.stderr, /the loop's run has ended\. The run has gone on for 31 minutes/);
  assert.doesNotMatch(gate.stderr, /blocked/);
  assert.deepEqual(ran(root), []);
  assert.equal(endedOf(root)?.why, "minutes");
  assert.equal(blockerOf(root), null);
  const paused = ok(pause(root));
  assert.match(paused.stdout, /It ran for 31 minutes/);
  assert.match(paused.stdout, /It ended at a limit\. The run has gone on for 31 minutes/);
});

test("AC-3: reaching the gate run limit blocks the story", async (t) => {
  const root = await loopProject(t, { loop: { maxGateRuns: 2 } });
  ok(arm(root));
  ok(gateCli(root));
  ok(gateCli(root));
  assert.equal(loopFile(root)?.gateRuns, 2);
  // The runs are used, and the last passed: the story may go on to its next step, which needs no gate run.
  assert.notEqual(nextJson(root).action, "stop");
  const third = gateCli(root);
  assert.equal(third.status, 1);
  assert.match(third.stderr, /The gate has run 2 times on S-001 in this run, and loop\.maxGateRuns is 2\./);
  assert.match(third.stderr, /S-001 is blocked for a person to look/);
  assert.equal(ran(root).length, 4);
  assert.equal(blockerOf(root)?.do, "Look at why the gate keeps running, then fix the cause, or split the story.");
  assert.equal(nextJson(root).action, "stop");
});

test("AC-3: a gate run that uses the last run and fails blocks the story at once, since a fix needs another", async (t) => {
  const root = await loopProject(t, { loop: { maxGateRuns: 2, maxFixAttempts: 5 } });
  ok(arm(root));
  says(root, "lint", "fail: one");
  fails(root);
  says(root, "lint", "fail: two");
  assert.match(fails(root), /The gate has run 2 times on S-001 in this run/);
  assert.equal(endedOf(root)?.why, "gate-runs");
  // gate --red counts as a run of the checks too.
  const red = await loopProject(t, {
    loop: { maxGateRuns: 1 },
    stories: [{ type: "feature", fields: ["tests: [test/a.test.js]"] }],
  });
  ok(arm(red));
  writeFiles(red, { "test/a.test.js": "// a test\n" });
  says(red, "test", "fail: not written yet");
  ok(runCli(red, ["gate", "--red"]));
  assert.equal(loopFile(red)?.gateRuns, 1);
  // Its tests failing is the point of red, so it is not a failure to fix, and the run has not ended.
  assert.deepEqual(loopFile(red)?.failing, {});
  assert.equal(loopFile(red)?.lastFailure, null);
  assert.equal(endedOf(red), null);
  const gate = gateCli(red);
  assert.equal(gate.status, 1);
  assert.match(gate.stderr, /The gate has run 1 time on S-001 in this run, and loop\.maxGateRuns is 1\./);
});

test("AC-3: reaching the changed file limit blocks the story for a person to look", async (t) => {
  const root = await loopProject(t, { loop: { maxChangedFiles: 2 } });
  ok(arm(root));
  writeFiles(root, { "src/a.js": "a\n", "src/b.js": "b\n" });
  assert.notEqual(nextJson(root).action, "stop");
  writeFiles(root, { "src/c.js": "c\n" });
  const stop = nextJson(root);
  assert.equal(stop.action, "stop");
  assert.match(
    stop.reason as string,
    /3 files have changed since S-001's part of the run began, and loop\.maxChangedFiles is 2\./,
  );
  const verify = runCli(root, ["story", "verify", "S-001", "AC-1=test/a.test.js"]);
  assert.equal(verify.status, 1);
  assert.match(verify.stderr, /^doggo-stack story verify: the loop's run has ended\. 3 files have changed/);
  assert.match(
    blockerOf(root)?.do ?? "",
    /^Look at the changes: keep what the story needs and undo the rest, or raise loop\.maxChangedFiles/,
  );
  assert.equal(endedOf(root)?.why, "changed-files");
});

test("AC-3: pausing a run past a limit that blocks still blocks the story, so pausing never steps over it", async (t) => {
  const root = await loopProject(t, { loop: { maxChangedFiles: 1 } });
  ok(arm(root));
  writeFiles(root, { "src/a.js": "a\n", "src/b.js": "b\n" });
  const paused = ok(pause(root));
  assert.match(paused.stdout, /It ended at a limit\. 2 files have changed/);
  assert.match(paused.stdout, /S-001 is blocked for a person to look\./);
  assert.match(blockerOf(root)?.reason ?? "", /^A limit of the loop was reached\. 2 files have changed/);
  assert.equal(loopFile(root), null);
});

test("AC-4: the limits are checked on every command that works a story, and the first to see one records it", async (t) => {
  const commands: string[][] = [
    ["gate"],
    ["gate", "--red"],
    ["story", "start", "S-001"],
    ["story", "verify", "S-001", "AC-1=test/a.test.js"],
    ["story", "review", "S-001", "--clean"],
    ["story", "done", "S-001"],
  ];
  const root = await loopProject(t);
  ok(arm(root));
  editLoop(root, (record) => {
    record.armedAt = minutesAgo(61);
  });
  for (const [index, command] of commands.entries()) {
    const before = index === 0 ? null : snapshot(root);
    const result = runCli(root, command);
    assert.equal(result.status, 1, command.join(" "));
    assert.match(result.stderr, /the loop's run has ended\. The run has gone on for 61 minutes/, command.join(" "));
    // The first command records the end. After it, nothing more is written.
    if (before) assert.equal(firstDifference(before, snapshot(root)), null, command.join(" "));
    assert.equal(endedOf(root)?.why, "minutes");
  }
  assert.deepEqual(ran(root), []);
  assert.equal(nextJson(root).action, "stop");
  // A person's own steps are not refused: a stopped run must not stop a person.
  const block = runCli(root, ["story", "block", "S-001", "--reason", "Out of time.", "--do", "Pick it up tomorrow."]);
  assert.equal(block.status, 0, block.stderr);
});

test("AC-4: next says stop with the reason in unattended mode too, and stop is the agent's", async (t) => {
  const root = await loopProject(t);
  ok(arm(root, "S-001", "--mode", "unattended"));
  editLoop(root, (record) => {
    record.armedAt = minutesAgo(90);
  });
  const stop = nextJson(root);
  assert.equal(stop.mode, "unattended");
  assert.equal(stop.action, "stop");
  assert.equal(stop.who, "agent");
  assert.equal(stop.waitingFor, null);
  assert.equal(stop.do, "End the run: disarm the loop, and report why it stopped and what is left to do.");
  const text = runCli(root, ["next"]);
  assert.match(
    text.stdout,
    /^Next: stop S-001\nWho: the agent\nWhy: The loop's run has reached a limit\. The run has gone on for 90 minutes/,
  );
  assert.match(text.stdout, /\nRun: doggo-stack loop pause\n$/);
});

test("AC-2: a limit keeps a blocker that is there already: the first reason is not replaced", async (t) => {
  const root = await loopProject(t, { loop: { maxFixAttempts: 0 } });
  ok(arm(root));
  ok(runCli(root, ["story", "block", "S-001", "--reason", "Waiting for the API key.", "--do", "Add it to .env."]));
  says(root, "lint", "fail");
  assert.match(
    fails(root),
    /A limit of the loop was reached\. lint has failed 1 gate run in a row.*, and S-001 is blocked/,
  );
  assert.equal(blockerOf(root)?.reason, "Waiting for the API key.");
  assert.equal(endedOf(root)?.why, "fix-attempts");
});

test("AC-3: a limit blocks only a story that is started: one whose start is gone is left as it is", async (t) => {
  const root = await loopProject(t, { loop: { maxChangedFiles: 1 } });
  ok(arm(root));
  // A person deletes the checkpoint, as the CLI says to when one cannot be read.
  rmSync(join(root, checkpointPath("S-001")));
  writeFiles(root, { "src/a.js": "a\n", "src/b.js": "b\n" });
  assert.equal(nextJson(root).action, "stop");
  const paused = ok(pause(root));
  assert.match(paused.stdout, /It ended at a limit\. 2 files have changed/);
  assert.doesNotMatch(paused.stdout, /blocked/);
  assert.equal(checkpointFile(root), null);
});

test("AC-4: a run that ends while the gate runs is left as it ended, and that run is not counted", async (t) => {
  const root = await loopProject(t, { gates: [gate("lint", "node checks/end.js")] });
  // A check that ends the run while it runs, as another command could while the gate holds no lock.
  writeFiles(root, {
    "checks/end.js": `const fs = require("node:fs");
const path = ".doggo-stack/local/loop.json";
const record = JSON.parse(fs.readFileSync(path, "utf8"));
record.ended = { why: "minutes", reason: "Ended while the gate ran.", at: new Date().toISOString() };
fs.writeFileSync(path, JSON.stringify(record));
process.exitCode = 1;
`,
  });
  ok(arm(root));
  assert.doesNotMatch(fails(root), /limit/);
  assert.deepEqual(endedOf(root), (loopFile(root) as { ended: unknown }).ended);
  assert.equal(endedOf(root)?.reason, "Ended while the gate ran.");
  assert.equal(loopFile(root)?.gateRuns, 0);
  assert.deepEqual(loopFile(root)?.failing, {});
});
