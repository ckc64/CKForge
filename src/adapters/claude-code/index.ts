// The Claude Code adapter (TD-40). It knows where Claude Code keeps things and what it calls its events.
// It returns a plan and writes nothing: core applies the plan, records it and reverses it.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Adapter, Bundle, FileOp, NeutralEvent } from "../../core/adapter.ts";
import { readProjectFile, UnsafePathError } from "../../core/fsx.ts";
import type { ToolCall } from "../../core/guard.ts";
import { dataOf } from "../../core/merge.ts";
import type { Permission } from "../../core/policy.ts";
import { CAPABILITIES, CAVEATS, installedVersion } from "./capabilities.ts";

const ID = "claude-code";

const EVENTS: Record<NeutralEvent, string> = {
  "session.start": "SessionStart",
  "tool.before": "PreToolUse",
  "turn.stop": "Stop",
};

// Files that show a project already uses Claude Code.
const OWN_PATHS = [".claude", ".claude/settings.json", ".claude/settings.local.json", "CLAUDE.md"];
const SETTINGS = [".claude/settings.json", ".claude/settings.local.json"];

// The tools the guard judges: the shell, and the ones that change files. Only these call it, so a read costs nothing.
const GUARDED_TOOLS = "Bash|Edit|Write|MultiEdit|NotebookEdit";

// A permission rule in Claude Code's own syntax. A path rule starting with one slash is relative to the project.
const ruleText = (permission: Permission, settings: string[]): string[] => {
  if (permission.kind === "command") return [`Bash(${permission.pattern})`];
  if (permission.kind === "path") return [`Edit(/${permission.pattern})`];
  return settings.map((path) => `Edit(/${path})`);
};

const RULE_NOTES = {
  deny: "a deny rule from the DOGGO Stack policy",
  ask: "an ask rule from the DOGGO Stack policy",
  allow: "an allow rule for the DOGGO Stack runtime",
};

// The policy as merged entries in the project's settings, one per rule. A rule is its own marker: a rule the person
// already has is left as theirs, and never taken out by uninstall.
function permissionOps(bundle: Bundle): FileOp[] {
  const ops: FileOp[] = [];
  if (!bundle.permissions) return ops;
  for (const list of ["deny", "ask", "allow"] as const) {
    const texts = [...new Set(bundle.permissions[list].flatMap((permission) => ruleText(permission, SETTINGS)))];
    for (const text of texts)
      ops.push({
        kind: "merge",
        path: ".claude/settings.json",
        id: `permission:${list}:${text}`,
        note: RULE_NOTES[list],
        op: { format: "json-array-entry", pointer: ["permissions", list], value: text, marker: JSON.stringify(text) },
      });
  }
  return ops;
}

const text = (value: unknown): string | null => (typeof value === "string" ? value : null);

// Whether a settings file turns every hook off. A file that cannot be read is not taken to: doctor reports the one
// that holds DOGGO Stack's entries, and Claude Code itself does not load the other.
function allHooksOff(root: string, path: string): boolean {
  let content: Buffer | null;
  try {
    content = readProjectFile(root, path)?.content ?? null;
  } catch (error) {
    if (error instanceof UnsafePathError) return false;
    throw error;
  }
  if (content === null) return false;
  const data = dataOf(content.toString("utf8"));
  return typeof data === "object" && data !== null && (data as Record<string, unknown>).disableAllHooks === true;
}

export const claudeCode: Adapter = {
  id: ID,
  name: "Claude Code",
  settings: SETTINGS,

  detect(root) {
    const paths = OWN_PATHS.filter((path) => existsSync(join(root, path)));
    return { found: paths.length > 0, paths };
  },

  capabilities() {
    return CAPABILITIES;
  },

  version: installedVersion,
  caveats: CAVEATS,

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
      const entry = { hooks: [{ type: "command", command }] };
      ops.push({
        kind: "merge",
        path: ".claude/settings.json",
        id: `hook:${event}`,
        note: `one hook entry (${name}) that calls the DOGGO Stack runtime`,
        op: {
          format: "json-array-entry",
          pointer: ["hooks", name],
          value: event === "tool.before" ? { matcher: GUARDED_TOOLS, ...entry } : entry,
          // The runtime path is in the command, so the entry can be recognised without any record of it.
          marker: bundle.runtime,
        },
      });
    }
    ops.push(...permissionOps(bundle));
    return ops;
  },

  hooksOff(root) {
    return SETTINGS.filter((path) => allHooksOff(root, path)).map((path) => ({
      text: `${path} turns every hook off with "disableAllHooks", DOGGO Stack's guard and stop gate included`,
      next: `Take "disableAllHooks" out of ${path}.`,
    }));
  },

  translate(agentEvent) {
    const match = (Object.entries(EVENTS) as [NeutralEvent, string][]).find(([, name]) => name === agentEvent);
    return match ? match[0] : null;
  },

  toolCall(input): ToolCall | null {
    const tool = input.tool_input;
    if (typeof tool !== "object" || tool === null) return null;
    const field = (name: string) => text((tool as Record<string, unknown>)[name]);
    const path = field("file_path");
    switch (input.tool_name) {
      case "Bash": {
        const command = field("command");
        return command === null ? null : { kind: "shell", command, cwd: text(input.cwd) };
      }
      case "Write": {
        const content = field("content");
        return path === null || content === null ? null : { kind: "write", path, content };
      }
      case "Edit": {
        const [old, now] = [field("old_string"), field("new_string")];
        if (path === null || old === null || now === null) return null;
        const all = (tool as Record<string, unknown>).replace_all === true;
        return { kind: "edit", path, edits: [{ old, new: now, all }] };
      }
      case "MultiEdit": {
        const edits = (tool as Record<string, unknown>).edits;
        if (path === null || !Array.isArray(edits)) return null;
        const read = edits.map((edit: Record<string, unknown>) => ({
          old: text(edit?.old_string),
          new: text(edit?.new_string),
          all: edit?.replace_all === true,
        }));
        if (read.some((edit) => edit.old === null || edit.new === null)) return { kind: "change", path };
        return { kind: "edit", path, edits: read as { old: string; new: string; all: boolean }[] };
      }
      case "NotebookEdit": {
        const notebook = field("notebook_path");
        return notebook === null ? null : { kind: "change", path: notebook };
      }
      default:
        return null;
    }
  },

  lastMessage(input) {
    return text(input.last_assistant_message);
  },

  // Claude Code's documented way to have Claude keep working at a stop: the reason is what it reads next. Unlike a
  // block, it is not shown to the person as a hook error (S-033). Claude Code's limit on continuations in a row stays
  // in force (TD-13).
  holdStop(reason) {
    return JSON.stringify({ hookSpecificOutput: { hookEventName: "Stop", additionalContext: reason } });
  },

  // A decision on standard output, with exit code 0. The tool's input is never rewritten (TD-33).
  answer(verdict) {
    return JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: verdict.decision,
        permissionDecisionReason: verdict.reason,
      },
    });
  },
};
