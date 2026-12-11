// What the `story` subcommands share: reading their arguments, and the checks that a story is approved and started.
import type { Checkpoint } from "../../core/evidence.ts";
import { LedgerError } from "../../core/ledger.ts";
import { type ApprovalCheck, checkApproval, type Story } from "../../core/story.ts";
import { UsageError } from "../io.ts";

export const STORY_ID = /^S-\d{3,}$/;

export interface ArgSpec {
  // Options that take a value, given at most once.
  options?: string[];
  // Options that take a value and may be given more than once, such as --finding.
  repeated?: string[];
  // Options that take no value, such as --clean.
  flags?: string[];
  // Whether words after the id are taken, such as AC-1=test/sign-in.test.ts. Otherwise they are an error.
  extras?: boolean;
}

export interface StoryArgs {
  id: string;
  values: Map<string, string[]>;
  flags: Set<string>;
  extras: string[];
}

// The story id a subcommand takes, then its options, given as `--name value` or `--name=value`. Anything else is a
// usage error: a typo must not be ignored.
export function storyArgs(command: string, args: string[], spec: ArgSpec = {}): StoryArgs {
  const label = `doggo-stack story ${command}`;
  const once = spec.options ?? [];
  const repeated = spec.repeated ?? [];
  const flagNames = spec.flags ?? [];
  const known = [...once, ...repeated, ...flagNames];
  const values = new Map<string, string[]>();
  const flags = new Set<string>();
  const words: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] as string;
    if (!arg.startsWith("-")) {
      words.push(arg);
      continue;
    }
    const equals = arg.indexOf("=");
    const name = equals < 0 ? arg : arg.slice(0, equals);
    if (!known.includes(name))
      throw new UsageError(
        `${label}: unknown option "${arg}".${known.length > 0 ? ` It takes: ${known.join(", ")}.` : ""}`,
      );
    if (flagNames.includes(name)) {
      if (equals >= 0) throw new UsageError(`${label}: ${name} takes no value.`);
      flags.add(name);
      continue;
    }
    if (values.has(name) && !repeated.includes(name)) throw new UsageError(`${label}: ${name} is given twice.`);
    const value = equals < 0 ? args[++index] : arg.slice(equals + 1);
    if (value === undefined) throw new UsageError(`${label}: ${name} needs a value after it.`);
    values.set(name, [...(values.get(name) ?? []), value]);
  }
  if (words.length === 0)
    throw new UsageError(`${label}: say which story, for example: doggo-stack story ${command} S-001`);
  if (words.length > 1 && !spec.extras)
    throw new UsageError(`${label}: it takes one story id, and was given ${words.join(", ")}.`);
  const [id, ...extras] = words as [string, ...string[]];
  if (!STORY_ID.test(id))
    throw new UsageError(`${label}: "${id}" is not a story id. A story id is S- and a number, such as S-001.`);
  return { id, values, flags, extras };
}

// Why an approval no longer holds, in words.
export function staleWhy(check: ApprovalCheck & { state: "stale" }): string {
  const parts = check.changed.map((part) =>
    part === "spec" ? "its criteria, their kinds or its type changed" : "the gate settings changed",
  );
  return `${parts.join(", and ")} after it was approved on ${check.approval.date}`;
}

// Refuses a story that a person has not approved as it reads now, with what to do. `doing` names what needs it.
export function requireApproval(story: Story, gates: string, doing = "start"): void {
  const { id, status } = story;
  if (status === "Done") throw new LedgerError(`${id} is Done.`);
  const again = `Approve it in a terminal with "doggo-stack story approve ${id}".`;
  if (status === "Draft") throw new LedgerError(`${id} is in Draft, and only an approved story can ${doing}. ${again}`);
  const check = checkApproval(story, gates);
  if (check.state === "none") throw new LedgerError(`${id} says Approved, and no approval is recorded in it. ${again}`);
  if (check.state === "stale") throw new LedgerError(`${id}'s approval is out of date: ${staleWhy(check)}. ${again}`);
}

export const blockedWhy = (id: string, checkpoint: Checkpoint) => {
  const blocked = checkpoint.blocked;
  if (!blocked) return "";
  return `${id} is blocked: ${blocked.reason} What to do: ${blocked.do} Once that is done, a person unblocks it with "doggo-stack story unblock ${id}".`;
};
