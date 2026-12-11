// S-029: the policy rendered into Claude Code's own permission rules, and the guard hook that `init` installs.
// Like every hook, the guard fails open: on an error of its own it prints nothing and exits 0.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { POLICY_DEFAULTS } from "../../src/core/policy.ts";
import { runCli } from "../helpers/cli.ts";
import { makeRepo, writeFiles } from "../helpers/fixtures.ts";
import { CONFIG, installedRepo, MANIFEST, read, SETTINGS } from "../helpers/install.ts";
import { arm, loopProject, ok } from "../helpers/loop.ts";
import { snapshot } from "../helpers/snapshot.ts";
import { storyPath, writeStory } from "../helpers/stories.ts";

interface Settings {
  permissions: { deny: string[]; ask: string[]; allow: string[] };
  hooks: { PreToolUse: { matcher?: string; hooks: { command: string }[] }[] };
}
const settings = (root: string) => JSON.parse(read(root, SETTINGS)) as Settings;

const bash = (command: string) => ({ tool_name: "Bash", tool_input: { command } });
const editing = (file_path: string, old_string = "a", new_string = "b") => ({
  tool_name: "Edit",
  tool_input: { file_path, old_string, new_string },
});

// Calls the guard as the entry init installed calls it, with the tool call on standard input.
function guard(root: string, call: object) {
  const entry = settings(root).hooks.PreToolUse.find((item) => item.hooks[0]?.command.includes(".doggo-stack/bin"));
  const command = entry?.hooks[0]?.command ?? "";
  const result = spawnSync("sh", ["-c", command], {
    cwd: root,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    encoding: "utf8",
    input: JSON.stringify({ hook_event_name: "PreToolUse", cwd: root, ...call }),
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

const decision = (stdout: string) =>
  stdout === ""
    ? null
    : (JSON.parse(stdout) as { hookSpecificOutput: { permissionDecision: string; permissionDecisionReason: string } })
        .hookSpecificOutput;

test("AC-1: init writes the policy into the config and renders it as Claude Code's own deny and ask rules", (t) => {
  const root = installedRepo("node-agent", t);
  assert.deepEqual(JSON.parse(read(root, CONFIG)).policy, POLICY_DEFAULTS);
  const { permissions, hooks } = settings(root);
  for (const rule of [
    "Edit(/.doggo-stack/local/**)",
    "Edit(/.doggo-stack/manifest.json)",
    "Edit(/.doggo-stack/approvals.json)",
    "Edit(/.doggo-stack/bin/**)",
    "Bash(gh pr merge *)",
    "Bash(git push --force*)",
    "Bash(git push * main)",
  ])
    assert.ok(permissions.deny.includes(rule), rule);
  for (const rule of [
    "Bash(rm -r*)",
    "Bash(git reset --hard*)",
    "Bash(npm publish*)",
    "Bash(terraform apply*)",
    "Bash(pnpm add *)",
    "Edit(/.doggo-stack/config.json)",
    "Edit(/.github/workflows/**)",
    "Edit(/.claude/settings.json)",
    "Edit(/.claude/settings.local.json)",
  ])
    assert.ok(permissions.ask.includes(rule), rule);
  // The user's own rule and hook stay where they were, first.
  assert.deepEqual(permissions.allow, ["Bash(npm test:*)", "Bash(node .doggo-stack/bin/doggo-stack.mjs *)"]);
  assert.equal(hooks.PreToolUse[0]?.matcher, "Bash");
  assert.equal(hooks.PreToolUse[1]?.matcher, "Bash|Edit|Write|MultiEdit|NotebookEdit");
  assert.match(hooks.PreToolUse[1]?.hooks[0]?.command ?? "", /hook claude-code PreToolUse$/);
});

test("AC-1: uninstall takes every rule out again, and the settings file is as it was, byte for byte", (t) => {
  const root = makeRepo("node-agent", t);
  const before = read(root, SETTINGS);
  ok(runCli(root, ["init", "--yes"]));
  ok(runCli(root, ["uninstall", "--yes"]));
  assert.equal(read(root, SETTINGS), before);
});

test("AC-1: a rule the user already had is theirs: init adds no second copy, and uninstall leaves it", (t) => {
  const root = makeRepo("node-agent", t);
  const own = read(root, SETTINGS).replace(
    '"allow": ["Bash(npm test:*)"]',
    '"allow": ["Bash(npm test:*)"],\n        "deny": ["Bash(gh pr merge *)"]',
  );
  writeFiles(root, { [SETTINGS]: own });
  const init = ok(runCli(root, ["init", "--yes"]));
  assert.match(init.stdout, /Skipped \.claude\/settings\.json: already in it, as yours; left as it is\./);
  assert.equal(settings(root).permissions.deny.filter((rule) => rule === "Bash(gh pr merge *)").length, 1);
  ok(runCli(root, ["uninstall", "--yes"]));
  assert.equal(read(root, SETTINGS), own);
});

test("AC-1: the policy in force decides the rules: a rule taken off the lists is not rendered", (t) => {
  const root = makeRepo("node-agent", t);
  const approval = POLICY_DEFAULTS.approval.filter((id) => id !== "deploy" && id !== "publish");
  writeFiles(root, {
    [CONFIG]: JSON.stringify({ schema: 1, policy: { never: [...POLICY_DEFAULTS.never, "publish"], approval } }),
  });
  ok(runCli(root, ["init", "--yes"]));
  const { permissions } = settings(root);
  assert.ok(!permissions.ask.some((rule) => rule.startsWith("Bash(firebase")), "deploy is off");
  assert.ok(permissions.deny.includes("Bash(npm publish*)"), "publish is never");
  assert.ok(!permissions.ask.includes("Bash(npm publish*)"));
});

test("AC-1: the plan shows the rules a line per kind, not one line each", (t) => {
  const root = makeRepo("node-agent", t);
  const plan = ok(runCli(root, ["init", "--dry-run"])).stdout;
  assert.match(
    plan,
    /merge +\.claude\/settings\.json +merged +adds a deny rule from the DOGGO Stack policy \(\d+ entries\)/,
  );
  assert.match(plan, /adds an ask rule from the DOGGO Stack policy \(\d+ entries\)/);
  assert.match(plan, /adds an allow rule for the DOGGO Stack runtime$/m);
  assert.ok(plan.split("\n").length < 60, "the plan stays short");
});

test("AC-2: the runtime is allowed, and the CLI still refuses an approval with no terminal", (t) => {
  const root = installedRepo("node-agent", t);
  assert.ok(settings(root).permissions.allow.includes("Bash(node .doggo-stack/bin/doggo-stack.mjs *)"));
  ok(runCli(root, ["story", "new", "Sign in with email"]));
  const approve = runCli(root, ["story", "approve", "S-001"]);
  assert.notEqual(approve.status, 0);
  assert.match(approve.stderr, /terminal/);
});

test("AC-3: through the installed entry, an edit to a record is denied with the command to use instead", (t) => {
  const root = installedRepo("node-agent", t);
  for (const path of [MANIFEST, ".doggo-stack/local/loop.json", `${root}/.doggo-stack/bin/doggo-stack.mjs`]) {
    const result = guard(root, editing(path));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(decision(result.stdout)?.permissionDecision, "deny", path);
  }
  const denied = decision(guard(root, bash("node .doggo-stack/bin/doggo-stack.mjs story approve S-001")).stdout);
  assert.equal(denied?.permissionDecision, "deny");
  assert.match(denied?.permissionDecisionReason ?? "", /in their own terminal/);
});

test("AC-3: an approved story's criteria are locked against an edit, and its notes are not", async (t) => {
  const root = await loopProject(t, { stories: [{ id: "S-001" }] });
  const path = `${root}/${storyPath("S-001")}`;
  assert.equal(
    decision(guard(root, editing(path, "| It works |", "| It mostly works |")).stdout)?.permissionDecision,
    "deny",
  );
  assert.equal(guard(root, editing(path, "Nothing yet.", "Built.")).stdout, "");
});

test("AC-4: through the installed entry, the guard asks before a command on the approval list and an edit to settings", (t) => {
  const root = installedRepo("node-agent", t);
  for (const call of [bash("rm -rf build"), bash("cd src && git clean -fd"), editing(`${root}/${SETTINGS}`)]) {
    const answer = decision(guard(root, call).stdout);
    assert.equal(answer?.permissionDecision, "ask", JSON.stringify(call));
    assert.match(answer?.permissionDecisionReason ?? "", /needs a person's approval first/);
  }
  const push = decision(guard(root, bash("git -C . push origin main")).stdout);
  assert.equal(push?.permissionDecision, "deny", "read as a push to the default branch");
});

test("AC-5: with no objection it prints nothing and exits 0, and it fails open on its own errors", (t) => {
  const root = installedRepo("node-agent", t);
  for (const call of [
    bash("npm test"),
    bash("git status"),
    editing(`${root}/src/greet.js`, "Hello", "Hi"),
    { tool_name: "Read", tool_input: { file_path: `${root}/${MANIFEST}` } },
    bash(`echo ${"$(".repeat(20)}x${")".repeat(20)}`),
  ])
    assert.deepEqual(guard(root, call), { status: 0, stdout: "", stderr: "" }, JSON.stringify(call));
  for (const input of ["not json", "", "[]", '{"tool_name": "Bash", "tool_input": "rm -rf /"}']) {
    const result = runCli(root, ["hook", "claude-code", "PreToolUse"], { input });
    assert.deepEqual([result.status, result.stdout, result.stderr], [0, "", ""], input);
  }
  const notInstalled = makeRepo("node-agent", t);
  const result = runCli(notInstalled, ["hook", "claude-code", "PreToolUse"], {
    input: JSON.stringify(bash("rm -rf x")),
  });
  assert.deepEqual([result.status, result.stdout, result.stderr], [0, "", ""]);
  // A config that cannot be read leaves the default policy in force.
  writeFiles(root, { [CONFIG]: "{ not json" });
  assert.equal(decision(guard(root, bash("rm -rf build")).stdout)?.permissionDecision, "ask");
});

test("AC-5: the guard leaves the project as it found it", (t) => {
  const root = installedRepo("node-agent", t);
  const before = snapshot(root);
  guard(root, bash("rm -rf build"));
  guard(root, editing(`${root}/${MANIFEST}`));
  assert.deepEqual(snapshot(root), before);
});

test("AC-6: with an unattended loop armed, what would be asked is denied, with the reason", async (t) => {
  const root = await loopProject(t);
  ok(arm(root, "S-001", "--mode", "unattended"));
  const answer = decision(guard(root, bash("rm -rf build")).stdout);
  assert.equal(answer?.permissionDecision, "deny");
  assert.match(answer?.permissionDecisionReason ?? "", /this run is unattended/);
  assert.match(answer?.permissionDecisionReason ?? "", /doggo-stack story block S-001 --reason/);
  assert.equal(guard(root, bash("npm test")).stdout, "");
});

test("AC-6: with a loop armed in hitl mode, the guard still asks", async (t) => {
  const root = await loopProject(t);
  ok(arm(root, "S-001"));
  assert.equal(decision(guard(root, bash("rm -rf build")).stdout)?.permissionDecision, "ask");
});

test("AC-7: it returns in 200 ms or less on the fixtures", async (t) => {
  const root = await loopProject(t);
  writeStory(root, { id: "S-002" });
  const calls = [
    bash("cd src && npm install left-pad && git push origin feature"),
    editing(`${root}/${storyPath("S-002")}`, "Nothing yet.", "Built."),
  ];
  for (const call of calls) {
    const times: number[] = [];
    for (let run = 0; run < 3; run += 1) {
      const began = performance.now();
      assert.equal(guard(root, call).status, 0);
      times.push(performance.now() - began);
    }
    // The fastest of three, so that a busy machine does not fail the test on one slow start.
    assert.ok(Math.min(...times) <= 200, `${times.map((ms) => Math.round(ms)).join(", ")} ms`);
  }
});
