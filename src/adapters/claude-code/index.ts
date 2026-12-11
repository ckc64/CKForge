// The Claude Code adapter (TD-40). It knows where Claude Code keeps things and what it calls its events.
// It returns a plan and writes nothing: core applies the plan, records it and reverses it.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Adapter, FileOp, NeutralEvent } from "../../core/adapter.ts";

const ID = "claude-code";

const EVENTS: Record<NeutralEvent, string> = {
  "session.start": "SessionStart",
  "tool.before": "PreToolUse",
  "turn.stop": "Stop",
};

// Files that show a project already uses Claude Code.
const OWN_PATHS = [".claude", ".claude/settings.json", ".claude/settings.local.json", "CLAUDE.md"];

export const claudeCode: Adapter = {
  id: ID,
  name: "Claude Code",
  settings: [".claude/settings.json", ".claude/settings.local.json"],

  detect(root) {
    const paths = OWN_PATHS.filter((path) => existsSync(join(root, path)));
    return { found: paths.length > 0, paths };
  },

  // Filled in M3a, when the real hooks and skills exist to be checked against agent versions.
  capabilities() {
    return [];
  },

  render(bundle) {
    const ops: FileOp[] = [];
    for (const rule of bundle.rules) {
      ops.push({
        kind: "file",
        path: `.claude/rules/${rule.name}.md`,
        class: "managed",
        content: rule.content,
        note: "rules that Claude Code loads by itself, so CLAUDE.md is not edited",
      });
    }
    for (const skill of bundle.skills) {
      for (const file of skill.files) {
        ops.push({
          kind: "file",
          path: `.claude/skills/${skill.name}/${file.path}`,
          class: "managed",
          content: file.content,
          note: `the ${skill.name} skill`,
        });
      }
    }
    for (const agent of bundle.agents) {
      ops.push({
        kind: "file",
        path: `.claude/agents/${agent.name}.md`,
        class: "managed",
        content: agent.content,
        note: `the ${agent.name} subagent`,
      });
    }
    for (const event of bundle.hooks) {
      const name = EVENTS[event];
      // The project folder comes from the agent, so the entry holds no path that exists on one machine only.
      const command = `node "$CLAUDE_PROJECT_DIR/${bundle.runtime}" hook ${ID} ${name}`;
      ops.push({
        kind: "merge",
        path: ".claude/settings.json",
        id: `hook:${event}`,
        note: `one hook entry (${name}) that calls the DOGGO Stack runtime`,
        op: {
          format: "json-array-entry",
          pointer: ["hooks", name],
          value: { hooks: [{ type: "command", command }] },
          // The runtime path is in the command, so the entry can be recognised without any record of it.
          marker: bundle.runtime,
        },
      });
    }
    return ops;
  },

  translate(agentEvent) {
    const match = (Object.entries(EVENTS) as [NeutralEvent, string][]).find(([, name]) => name === agentEvent);
    return match ? match[0] : null;
  },
};
