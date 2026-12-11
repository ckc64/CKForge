// The stop gate (S-030, TD-13, ARCHITECTURE section 6): while a loop is armed, a stop is held back when the router
// still names an action the agent can take, so that a run does not end half way. It never traps anyone. It is
// silent with no loop armed, it lets the session end at stop, finished, wait and any action that is a person's, and
// it fails open. `doggo-stack loop pause` disarms it, and the agent's own limit on continuations stays in force.
import type { RunMode } from "./config.ts";
import { estimateTokens } from "./gates.ts";
import { PAUSE_COMMAND } from "./loop.ts";
import type { Action } from "./router.ts";

// A held stop's reason is read by the agent at every hold, so it is kept short.
export const STOP_REASON_TOKENS = 100;
const ENDS = new Set(["stop", "finished", "wait"]);

// True when a message ends by asking the person something. In human in the loop mode that is how the agent asks
// before going on (TD-34), so a stop that asks is let through.
export function asksPerson(message: string): boolean {
  const end = message.trim().replace(/[\s*_`"')\]]+$/, "");
  return end.endsWith("?");
}

// Why the stop is held, or null to let the session end. `lastMessage` is what the agent said last, when known.
export function holdReason(action: Action, mode: RunMode, lastMessage: string | null): string | null {
  if (action.who === "person" || ENDS.has(action.action)) return null;
  // In human in the loop mode a person is there. A stop that asks them, or one whose words are not known, ends.
  if (mode === "hitl" && (lastMessage === null || asksPerson(lastMessage))) return null;
  const subject = action.story ? ` ${action.story}` : "";
  const head = `The armed loop has an action left: ${action.action}${subject}.`;
  const run = action.command ? ` Run: ${action.command}` : "";
  const tail =
    mode === "hitl"
      ? " Ask the person before you go on, and end your message with the question."
      : ` Take it, then ask doggo-stack next again. To end the run instead: ${PAUSE_COMMAND}.`;
  const budget = STOP_REASON_TOKENS * 3;
  const fixed = `${head}${run}${tail}`;
  // What to do, in words, fills what the budget leaves, cut at a word if it must be.
  const room = budget - fixed.length - 2;
  let todo = room > 20 ? action.do : "";
  if (todo.length > room) todo = `${todo.slice(0, Math.max(0, room - 3)).replace(/\s+\S*$/, "")}...`;
  const reason = todo ? `${head} ${todo}${run}${tail}` : fixed;
  return estimateTokens(reason) <= STOP_REASON_TOKENS ? reason : fixed.slice(0, budget);
}
