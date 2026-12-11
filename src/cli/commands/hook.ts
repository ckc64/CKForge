// `doggo-stack hook <agent> <event>`: what the hook entries that DOGGO Stack installs call.
// Hooks fail open (TD-02): whatever happens here, the agent's session goes on. So this never fails and never throws.
// The one exception is the reviewer's guard, below.
import { readFileSync } from "node:fs";
import { adapters } from "../adapters.ts";
import { EXIT, type Io } from "../io.ts";

// How a hook refuses a tool call in Claude Code: this exit code, with the reason on standard error for the agent.
const REFUSE = 2;

// What the reviewer may run: a read-only git command, alone, with no shell operator, no substitution and no option
// that writes a file or runs a program of the repository's choosing.
const READ_ONLY_GIT = /^git (diff|log|show|status)( [^;&|`$<>(){}\\\r\n]*)?$/;
const WRITES = /(^| )--(output|ext-diff|textconv)\b/;

export const reviewerMayRun = (command: string) => READ_ONLY_GIT.test(command) && !WRITES.test(command);

// The watchdog subagent's guard (S-026). Its own PreToolUse entry, matched on Bash, calls this with "reviewer". It
// fails closed: a call it cannot read as one of those commands is refused. That costs the reviewer one command, and
// never the session (TD-50).
function reviewerGuard(agent: string, agentEvent: string, io: Io): number {
  const said = "The watchdog reviewer reads only. It may run git diff, git log, git show and git status, one at a time";
  try {
    const event = adapters.find((adapter) => adapter.id === agent)?.translate(agentEvent) ?? null;
    const call = JSON.parse(readFileSync(0, "utf8")) as { tool_name?: unknown; tool_input?: { command?: unknown } };
    const command = call.tool_input?.command;
    if (event === "tool.before" && call.tool_name === "Bash" && typeof command === "string")
      if (reviewerMayRun(command.trim())) return EXIT.ok;
      else {
        io.err(`${said}, with no pipe, redirect or option that writes. Refused: ${command.trim().slice(0, 200)}`);
        return REFUSE;
      }
    io.err(`${said}. This call could not be read as one, so it is refused.`);
  } catch {
    io.err(`${said}. This call could not be read, so it is refused.`);
  }
  return REFUSE;
}

export function hook(args: string[], io: Io): number {
  const [agent = "", agentEvent = "", role = ""] = args;
  if (role === "reviewer") return reviewerGuard(agent, agentEvent, io);
  try {
    const event = adapters.find((adapter) => adapter.id === agent)?.translate(agentEvent) ?? null;
    // Nothing listens yet. The session start digest and the guard arrive in M3a (S-028, S-029).
    void event;
  } catch {
    // Fail open.
  }
  return EXIT.ok;
}
