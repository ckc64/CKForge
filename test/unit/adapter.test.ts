// S-031: the Claude Code adapter's capability table, and how a version stands against it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { claudeCode } from "../../src/adapters/claude-code/index.ts";
import type { Capability } from "../../src/core/adapter.ts";
import { standing } from "../../src/core/capabilities.ts";

test("AC-1: each capability DOGGO Stack uses has the lowest version known to have it", () => {
  const table = claudeCode.capabilities();
  for (const id of [
    "hooks",
    "hook-decision",
    "session-start",
    "stop-hold",
    "skills",
    "subagents",
    "rules",
    "permission-rules",
  ])
    assert.ok(
      table.some((capability) => capability.id === id),
      `the table has ${id}`,
    );
  assert.equal(new Set(table.map((capability) => capability.id)).size, table.length, "no id twice");
  for (const capability of table) {
    assert.ok(capability.since === null || /^\d+\.\d+\.\d+$/.test(capability.since), capability.id);
    for (const words of [capability.name, capability.use, capability.without])
      assert.ok(words.length > 0 && !/[.]$/.test(words), `${capability.id}: "${words}" is set and has no full stop`);
  }
});

test("AC-1: a version has what came before it, lacks what came after, and an unrecorded one is not judged", () => {
  const at = (since: string | null): Capability => ({ id: "x", name: "x", since, use: "x", without: "x" });
  assert.equal(standing(at("2.1.0"), "2.1.0"), "has");
  assert.equal(standing(at("2.1.0"), "2.1.10"), "has");
  assert.equal(standing(at("2.1.47"), "2.1.9"), "missing");
  assert.equal(standing(at("1.0.38"), "0.2.99"), "missing");
  assert.equal(standing(at(null), "2.1.340"), "not-on-record");
});

test("AC-4: the adapter says what S-033 saw of its guard in the bypass permission mode, and on which version", () => {
  assert.ok(
    claudeCode.caveats.some((caveat) => /bypass permission mode, version \d+\.\d+\.\d+ still ran/.test(caveat)),
  );
  assert.ok(
    claudeCode.caveats.some((caveat) => /another hook rewrites the call/.test(caveat)),
    "S-033 AC-2",
  );
});

test("S-038 AC-4: the adapter reads the session and its permission mode from the hook input, and lists the modes", () => {
  const input = { session_id: "abc123", permission_mode: "acceptEdits", hook_event_name: "PreToolUse" };
  assert.equal(claudeCode.session(input), "abc123");
  assert.equal(claudeCode.permissionMode(input), "acceptEdits");
  assert.equal(claudeCode.session({}), null);
  assert.equal(claudeCode.permissionMode({ permission_mode: 3 }), null);
  assert.deepEqual(claudeCode.refusingModes, ["acceptEdits", "bypassPermissions"]);
  const mode = claudeCode.capabilities().find((capability) => capability.id === "hook-permission-mode");
  assert.equal(mode?.since, "2.1.340");
});
