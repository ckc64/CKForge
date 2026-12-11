// S-009: `doctor` says whether an install is healthy, and what to do about each finding. It changes nothing.
import assert from "node:assert/strict";
import { appendFileSync, chmodSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";
import { CAPABILITIES } from "../../src/adapters/claude-code/capabilities.ts";
import type { Io } from "../../src/cli/io.ts";
import { main } from "../../src/cli/main.ts";
import { compareVersions } from "../../src/core/version.ts";
import { CRASHED, runCli } from "../helpers/cli.ts";
import { applyChanges, type Change, makeRepo, writeFiles } from "../helpers/fixtures.ts";
import { CONFIG, IGNORE, installedRepo, MANIFEST, RULE, RUNTIME, read, SETTINGS, SKILL } from "../helpers/install.ts";
import { firstDifference, snapshot } from "../helpers/snapshot.ts";

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

// Runs doctor and checks the rules every run must keep: nothing changes, and every finding says what to do next.
function doctor(root: string, ...extra: string[]) {
  return doctorWith(root, {}, ...extra);
}

function doctorWith(root: string, env: Record<string, string>, ...extra: string[]) {
  const before = snapshot(root);
  const result = runCli(root, ["doctor", ...extra], { env });
  if (!extra.includes("--repair"))
    assert.equal(firstDifference(before, snapshot(root)), null, "doctor changed something");
  for (const line of result.stdout.split("\n").filter((text) => /^\s+problem\s/.test(text))) {
    assert.match(line, / Next: \S/, `a finding without a next step: ${line}`);
  }
  return result;
}

const finding = (text: string) => new RegExp(`^\\s+problem\\s.*${text}`, "m");

test("a healthy install is reported as healthy", (t) => {
  const root = installedRepo("node-agent", t);
  const result = doctor(root);
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /healthy/);
  assert.ok(!/problem/.test(result.stdout));
});

test("a managed file the user modified is reported", (t) => {
  const root = installedRepo("node-agent", t);
  writeFiles(root, { [RULE]: "# mine now\n" });
  const result = doctor(root);
  assert.equal(result.status, 1);
  assert.match(result.stdout, finding(`modified: ${literal(RULE)}`));
});

test("a missing file is reported, and init puts it back", (t) => {
  const root = installedRepo("node-agent", t);
  rmSync(join(root, SKILL));
  const result = doctor(root);
  assert.equal(result.status, 1);
  assert.match(result.stdout, finding(`missing: ${literal(SKILL)}`));
  assert.match(result.stdout, /doggo-stack init/);
  assert.equal(runCli(root, ["init", "--yes"]).status, 0);
  assert.equal(doctor(root).status, 0);
});

test("a runtime that does not match its recorded hash is reported", (t) => {
  const root = installedRepo("node-agent", t);
  appendFileSync(join(root, RUNTIME), "\n// changed\n");
  const result = doctor(root);
  assert.equal(result.status, 1);
  assert.match(result.stdout, finding(`runtime ${literal(RUNTIME)} does not match`));
});

test("a merged entry that was changed or taken out is reported", (t) => {
  const changed = installedRepo("node-agent", t);
  writeFiles(changed, {
    [SETTINGS]: read(changed, SETTINGS).replace(
      "hook claude-code SessionStart",
      "hook claude-code SessionStart --mine",
    ),
  });
  assert.match(doctor(changed).stdout, finding(`DOGGO Stack's entry in ${literal(SETTINGS)} was changed`));

  const removed = installedRepo("gitignore", t);
  writeFiles(removed, { [IGNORE]: read(removed, IGNORE).replace(/\n?# doggo-stack:start[\s\S]*$/, "") });
  const result = doctor(removed);
  assert.equal(result.status, 1);
  assert.match(result.stdout, finding(`DOGGO Stack's entry is missing from ${literal(IGNORE)}`));
});

test("an old Node version is reported", (t) => {
  const root = installedRepo("node-agent", t);
  const out: string[] = [];
  const io: Io = {
    out: (text) => out.push(text),
    err: (text) => out.push(text),
    ask: () => null,
    cwd: root,
    nodeVersion: "20.11.1",
    terminal: false,
  };
  const before = snapshot(root);
  return main(["doctor"], io).then((status) => {
    assert.equal(status, 1);
    assert.match(out.join("\n"), finding("Node 20\\.11\\.1"));
    assert.equal(firstDifference(before, snapshot(root)), null);
  });
});

test("a folder that is not a git repo is reported, and nothing is created", (t) => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "doggo-stack-nogit-")));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const args of [[], ["--repair"]]) {
    const result = doctor(dir, ...args);
    assert.equal(result.status, 1);
    assert.match(result.stdout, finding("not inside a git repository"));
    assert.equal(snapshot(dir).size, 0);
  }
});

test("files that differ only in line ending style are not reported as modified", (t) => {
  const root = installedRepo("node-agent", t);
  for (const path of [RULE, SKILL, CONFIG]) writeFileSync(join(root, path), read(root, path).replaceAll("\n", "\r\n"));
  const result = doctor(root);
  assert.equal(result.status, 0, result.stdout);
});

test("a file at a path DOGGO Stack uses is noted even when DOGGO Stack is not installed", (t) => {
  // For example a file that an interrupted run wrote and the person then edited, so recovery left it alone.
  const result = doctor(makeRepo("collision", t));
  assert.equal(result.status, 0);
  assert.match(result.stdout, /not installed/);
  assert.match(result.stdout, /note\s+\.claude\/rules\/doggo-stack\.md is at a path DOGGO Stack uses.*init will stop/);
});

test("a project without DOGGO Stack is reported as such", (t) => {
  const result = doctor(makeRepo("node-agent", t));
  assert.equal(result.status, 0);
  assert.match(result.stdout, /not installed/);
});

test("an interrupted run is reported, and only --repair puts it right", (t) => {
  const root = makeRepo("node-agent", t);
  const pristine = snapshot(root);
  assert.equal(runCli(root, ["init", "--yes"], { crashAfterWrites: 8 }).status, CRASHED);
  const result = doctor(root);
  assert.equal(result.status, 1);
  assert.match(result.stdout, finding('an earlier "init" was interrupted'));
  assert.match(result.stdout, /doctor --repair/);
  const repaired = doctor(root, "--repair");
  assert.match(repaired.stdout, /put back as it was/);
  assert.equal(firstDifference(pristine, snapshot(root)), null);
});

test("doctor changes nothing unless --repair is given, whatever state it finds", (t) => {
  const states: ((root: string) => void)[] = [
    (root) => rmSync(join(root, MANIFEST)),
    (root) => writeFileSync(join(root, MANIFEST), "{ not json"),
    (root) => writeFiles(root, { [RULE]: "mine\n" }),
    (root) => rmSync(join(root, SKILL)),
  ];
  for (const breakIt of states) {
    const root = installedRepo("node-agent", t);
    breakIt(root);
    assert.equal(doctor(root).status, 1);
  }
});

test("a manifest written by a newer DOGGO Stack is reported, and even --repair leaves it alone", (t) => {
  const root = installedRepo("node-agent", t);
  writeFileSync(
    join(root, MANIFEST),
    JSON.stringify({ ...JSON.parse(read(root, MANIFEST)), schema: 99, runtime: "9.9.9" }),
  );
  const before = snapshot(root);
  for (const args of [[], ["--repair"]]) {
    const result = doctor(root, ...args);
    assert.equal(result.status, 1);
    assert.match(result.stdout, finding("newer DOGGO Stack"));
    assert.equal(firstDifference(before, snapshot(root)), null);
  }
});

test("init, then changes to the project, then doctor, then uninstall: every user change is intact", (t) => {
  const work: Change[] = [
    { edit: "src/greet.js", content: "export const greet = (name) => name;\n" },
    { add: ".claude/rules/team.md", content: "# Team rules\n" },
    { remove: "CLAUDE.md" },
    { append: IGNORE, text: "dist/\n" },
  ];
  const root = makeRepo("node-agent", t);
  assert.equal(runCli(root, ["init", "--yes"]).status, 0);
  applyChanges(root, work);
  doctor(root);
  doctor(root, "--repair");
  assert.equal(runCli(root, ["uninstall", "--yes"]).status, 0);

  const expected = makeRepo("node-agent", t);
  applyChanges(expected, [...work.filter((change) => !("append" in change)), { add: IGNORE, content: "dist/\n" }]);
  assert.equal(firstDifference(snapshot(expected), snapshot(root)), null);
});

// A stand-in for claude, first on the PATH, that prints the given line and exits with the given status.
function fakeClaude(t: { after(fn: () => void): void }, line: string, status = 0): Record<string, string> {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "doggo-claude-")));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  if (process.platform === "win32")
    writeFileSync(join(dir, "claude.cmd"), `@echo off\r\necho ${line}\r\nexit /b ${status}\r\n`);
  else {
    writeFileSync(join(dir, "claude"), `#!/bin/sh\necho '${line}'\nexit ${status}\n`);
    chmodSync(join(dir, "claude"), 0o755);
  }
  const key = Object.keys(process.env).find((name) => name.toUpperCase() === "PATH") ?? "PATH";
  return { [key]: `${dir}${delimiter}${process.env[key] ?? ""}` };
}

const lines = (stdout: string, label: string) => stdout.split("\n").filter((line) => line.startsWith(`  ${label} `));

test("S-031 AC-2: doctor prints what DOGGO Stack uses against the installed Claude Code version", (t) => {
  const root = installedRepo("node-agent", t);
  const result = doctorWith(root, fakeClaude(t, "2.1.340 (Claude Code)"));
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /^Claude Code 2\.1\.340, against what DOGGO Stack uses of it:$/m);
  assert.equal(lines(result.stdout, "has").length, CAPABILITIES.length);
  for (const capability of CAPABILITIES)
    assert.match(
      result.stdout,
      new RegExp(`^  has +${literal(capability.name)}, from ${literal(capability.since ?? "")}$`, "m"),
    );
  assert.deepEqual(lines(result.stdout, "warning"), []);
  assert.match(result.stdout, /The install is healthy/);
});

test("S-031 AC-2, AC-3: what an older Claude Code lacks is marked, as a warning and never an error", (t) => {
  const root = installedRepo("node-agent", t);
  const result = doctorWith(root, fakeClaude(t, "2.0.30 (Claude Code)"));
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /The install is healthy/);
  assert.ok(!/problem/.test(result.stdout));
  const lacking = CAPABILITIES.filter(
    (capability) => capability.since !== null && compareVersions(capability.since, "2.0.30") > 0,
  );
  assert.ok(lacking.length >= 4);
  const warnings = lines(result.stdout, "warning");
  assert.equal(warnings.length, lacking.length, result.stdout);
  for (const capability of lacking)
    assert.ok(
      warnings.some(
        (line) =>
          line.includes(`${capability.name} needs Claude Code ${capability.since} or later`) &&
          line.includes(`Without it: ${capability.without}.`),
      ),
      `${capability.id} is marked missing, with what happens without it`,
    );
  assert.equal(lines(result.stdout, "has").length, CAPABILITIES.length - lacking.length);
});

test("S-031 AC-2: when Claude Code cannot be found, or does not say its version, doctor says so", (t) => {
  const root = installedRepo("node-agent", t);
  for (const env of [fakeClaude(t, "claude: command not found", 127), fakeClaude(t, "Claude Code")]) {
    const result = doctorWith(root, env);
    assert.equal(result.status, 0, result.stdout);
    assert.match(result.stdout, /^Claude Code was not found, or did not say its version, so it is not checked\./m);
    assert.equal(lines(result.stdout, "uses").length, CAPABILITIES.length);
    assert.deepEqual([...lines(result.stdout, "has"), ...lines(result.stdout, "warning")], []);
  }
});

test("S-031 AC-4, S-033 AC-1: doctor says what was seen of the guard in the bypass permission mode", (t) => {
  const root = installedRepo("node-agent", t);
  for (const env of [fakeClaude(t, "2.1.340 (Claude Code)"), fakeClaude(t, "", 1)])
    assert.match(
      doctorWith(root, env).stdout,
      /^ {2}note +In Claude Code's bypass permission mode, version 2\.1\.340 still ran DOGGO Stack's guard/m,
    );
});
