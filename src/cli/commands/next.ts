// `doggo-stack next` (S-016): the one next action, and why, as text or as JSON. It only reads, so a hook or a skill
// can ask it at any time, and the same files always give the same answer (TD-08).

import type { RunMode } from "../../core/config.ts";
import { type Action, type Goal, readRouterState, route } from "../../core/router.ts";
import { agentSettings } from "../adapters.ts";
import { EXIT, type Io, UsageError } from "../io.ts";
import { findProject } from "./shared.ts";
import { STORY_ID } from "./story-shared.ts";

// The JSON's version. A field is never removed or renamed, and no field changes its meaning, without raising it
// (TD-48 item 7). test/e2e/next.test.ts pins the fields that each number promises.
export const NEXT_SCHEMA = 1;

const LABEL = "doggo-stack next";
const FEATURE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface NextArgs {
  json: boolean;
  mode: RunMode;
  goal: Goal;
}

function nextArgs(args: string[]): NextArgs {
  const result: NextArgs = { json: false, mode: "hitl", goal: { kind: "project" } };
  const given = new Set<string>();
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] as string;
    const equals = arg.indexOf("=");
    const name = arg.startsWith("--") && equals >= 0 ? arg.slice(0, equals) : arg;
    if (!["--json", "--mode", "--feature", "--story"].includes(name))
      throw new UsageError(`${LABEL}: unknown option "${arg}". It takes: --json, --mode, --feature, --story.`);
    if (given.has(name)) throw new UsageError(`${LABEL}: ${name} is given twice.`);
    given.add(name);
    if (name === "--json") {
      if (equals >= 0) throw new UsageError(`${LABEL}: --json takes no value.`);
      result.json = true;
      continue;
    }
    const value = equals >= 0 ? arg.slice(equals + 1) : args[++index];
    if (value === undefined) throw new UsageError(`${LABEL}: ${name} needs a value after it.`);
    if (name === "--mode") {
      if (value !== "hitl" && value !== "unattended")
        throw new UsageError(`${LABEL}: --mode is hitl or unattended, and was given "${value}".`);
      result.mode = value;
    } else if (name === "--feature") {
      if (!FEATURE.test(value))
        throw new UsageError(`${LABEL}: "${value}" is not a feature name: lower case letters, digits and dashes.`);
      result.goal = { kind: "feature", feature: value };
    } else {
      if (!STORY_ID.test(value))
        throw new UsageError(`${LABEL}: "${value}" is not a story id. A story id is S- and a number, such as S-001.`);
      result.goal = { kind: "story", story: value };
    }
  }
  if (given.has("--feature") && given.has("--story"))
    throw new UsageError(`${LABEL}: the goal is one story or one feature: give --story or --feature, not both.`);
  return result;
}

// The JSON that schema 1 promises.
export function nextJson(action: Action, goal: Goal, mode: RunMode) {
  return {
    schema: NEXT_SCHEMA,
    action: action.action,
    who: action.who,
    story: action.story,
    reason: action.reason,
    do: action.do,
    command: action.command,
    waitingFor: action.waitingFor,
    mode,
    goal: {
      kind: goal.kind,
      name: goal.kind === "story" ? goal.story : goal.kind === "feature" ? goal.feature : null,
    },
  };
}

// The text: what, who, why, what to do, and the command.
export function nextText(action: Action): string[] {
  const subject = action.story ? ` ${action.story}` : "";
  const title =
    action.action === "wait"
      ? `wait${action.waitingFor ? `, for a person to ${action.waitingFor}${subject}` : subject}`
      : `${action.action}${subject}`;
  const lines = [
    `Next: ${title}`,
    `Who: ${action.who === "agent" ? "the agent" : "a person"}`,
    `Why: ${action.reason}`,
    `Do: ${action.do}`,
  ];
  if (action.command) lines.push(`Run: ${action.command}`);
  return lines;
}

export function next(args: string[], io: Io): number {
  const { json, mode, goal } = nextArgs(args);
  const found = findProject(io, "next");
  if (!found) return EXIT.failed;
  const action = route(readRouterState(found.root, agentSettings), goal, mode);
  if (json) io.out(JSON.stringify(nextJson(action, goal, mode), null, 2));
  else for (const line of nextText(action)) io.out(line);
  return EXIT.ok;
}
