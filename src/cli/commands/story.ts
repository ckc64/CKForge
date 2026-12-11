// `doggo-stack story`: the commands that work on story files and on a story's local progress (TD-25, TD-46).
// `new` writes a Draft (S-010). `approve` locks a story's criteria, in a terminal, and `start` records the content it
// starts from (S-014). `block` records why a story cannot go on, and `unblock`, in a terminal, clears it.
import { gatesHash, readApprovals } from "../../core/approvals.ts";
import { CONFIG_PATH } from "../../core/bundle.ts";
import { today } from "../../core/clock.ts";
import { type Gate, readConfig } from "../../core/config.ts";
import { blockerTextProblem, type Checkpoint, checkpointChange } from "../../core/evidence.ts";
import { takeFingerprint } from "../../core/fingerprint.ts";
import { applyTransaction, withProject } from "../../core/fsx.ts";
import {
  checkpointOf,
  findStory,
  LedgerError,
  type StoryFile,
  startedStory,
  storiesFolder,
  takenNumbers,
} from "../../core/ledger.ts";
import {
  type ApprovalCheck,
  checkApproval,
  KINDS,
  newStoryText,
  nextStoryId,
  parseStory,
  type Story,
  setApproval,
  setStatus,
  slugify,
  specHash,
} from "../../core/story.ts";
import { EXIT, type Io, saidYes, UsageError } from "../io.ts";
import { isExpected, needsPerson, projectRoot, reportRecovery } from "./shared.ts";

type Subcommand = (args: string[], io: Io) => number;

const subcommands: Record<string, Subcommand> = {
  new: storyNew,
  approve: storyApprove,
  start: storyStart,
  block: storyBlock,
  unblock: storyUnblock,
};

export function story(args: string[], io: Io): number {
  const [name, ...rest] = args;
  const names = Object.keys(subcommands).join(", ");
  if (name === undefined) throw new UsageError(`doggo-stack story: say what to do. It takes: ${names}.`);
  const run = Object.hasOwn(subcommands, name) ? subcommands[name] : undefined;
  if (!run) throw new UsageError(`doggo-stack story: unknown subcommand "${name}". It takes: ${names}.`);
  try {
    return run(rest, io);
  } catch (error) {
    if (!isExpected(error)) throw error;
    io.err(`doggo-stack story ${name}: ${error.message}`);
    return EXIT.failed;
  }
}

// ---------------------------------------------------------------- new

// Words after `new` make the title. `--` ends the options, so a title may start with a hyphen.
function readTitle(args: string[]): string {
  const words: string[] = [];
  let options = true;
  for (const arg of args) {
    if (options && arg === "--") options = false;
    else if (options && arg.startsWith("-") && arg !== "-")
      throw new UsageError(`doggo-stack story new: unknown option "${arg}". It takes none.`);
    else words.push(arg);
  }
  const title = words.join(" ").trim();
  if (title === "")
    throw new UsageError(
      'doggo-stack story new: give the story a title, for example: doggo-stack story new "Sign in with email"',
    );
  if (/[\r\n]/.test(title)) throw new UsageError("doggo-stack story new: the title must be one line.");
  return title;
}

// Creates a story in Draft at the next free id. It never overwrites a file (S-010, AC-6).
function storyNew(args: string[], io: Io): number {
  const title = readTitle(args);
  const root = projectRoot(io, "story new");
  if (!root) return EXIT.failed;

  return withProject(root, "story new", (recovered) => {
    reportRecovery(io, recovered);
    const folder = storiesFolder(root);
    const id = nextStoryId(takenNumbers(root, folder));
    const path = `${folder}/${id}-${slugify(title)}.md`;
    const content = newStoryText(id, title);
    // A title that would not read back as written is caught here, before anything is written.
    if (parseStory(content, path).title !== title) throw new Error(`the title did not read back as written: ${title}`);
    // Nothing may be at the path. The number is above every one in the folder, and the write checks again.
    applyTransaction(root, "story new", { writes: [{ path, content, expect: null }] });
    io.out(`Created ${path}, story ${id}, in Draft.`);
    io.out(
      `Next: write the story and its acceptance criteria, then approve it in a terminal with "doggo-stack story approve ${id}".`,
    );
    return EXIT.ok;
  });
}

// ---------------------------------------------------------------- the arguments of the other subcommands

const STORY_ID = /^S-\d{3,}$/;

// The one story id a subcommand takes, and the values of the options it allows, given as `--name value` or
// `--name=value`. Anything else is a usage error: a typo must not be ignored.
function storyArgs(
  command: string,
  args: string[],
  options: string[] = [],
): { id: string; values: Map<string, string> } {
  const label = `doggo-stack story ${command}`;
  const values = new Map<string, string>();
  const ids: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] as string;
    if (!arg.startsWith("-")) {
      ids.push(arg);
      continue;
    }
    const equals = arg.indexOf("=");
    const name = equals < 0 ? arg : arg.slice(0, equals);
    if (!options.includes(name)) {
      const known = options.length > 0 ? ` It takes: ${options.join(", ")}.` : "";
      throw new UsageError(`${label}: unknown option "${arg}".${known}`);
    }
    if (values.has(name)) throw new UsageError(`${label}: ${name} is given twice.`);
    const value = equals < 0 ? args[++index] : arg.slice(equals + 1);
    if (value === undefined) throw new UsageError(`${label}: ${name} needs a value after it.`);
    values.set(name, value);
  }
  if (ids.length === 0)
    throw new UsageError(`${label}: say which story, for example: doggo-stack story ${command} S-001`);
  if (ids.length > 1) throw new UsageError(`${label}: it takes one story id, and was given ${ids.join(", ")}.`);
  const id = ids[0] as string;
  if (!STORY_ID.test(id))
    throw new UsageError(`${label}: "${id}" is not a story id. A story id is S- and a number, such as S-001.`);
  return { id, values };
}

// ---------------------------------------------------------------- approve

// Why an approval no longer holds, in words.
function staleWhy(check: ApprovalCheck & { state: "stale" }): string {
  const parts = check.changed.map((part) =>
    part === "spec" ? "its criteria, their kinds or its type changed" : "the gate settings changed",
  );
  return `${parts.join(", and ")} after it was approved on ${check.approval.date}`;
}

// The gates as approved, which a story's approval binds. Refuses while the gates in the config are not those
// (TD-46 item 4).
function approvedGates(root: string, gates: Gate[], hash: string): { date: string } {
  if (gates.length === 0)
    throw new LedgerError(
      `there are no gates in ${CONFIG_PATH}, and a story is approved against the project's checks. ` +
        'Add them under "gates", then approve them in a terminal with "doggo-stack gate approve".',
    );
  const approved = readApprovals(root).gates;
  if (approved?.hash !== hash)
    throw new LedgerError(
      `${approved ? `the gates in ${CONFIG_PATH} differ from the ones approved on ${approved.date}` : "no gates are approved in this project yet"}, ` +
        'and a story\'s approval binds the approved gates. Approve them first, in a terminal, with "doggo-stack gate approve".',
    );
  return { date: approved.date };
}

const KIND_SAYS: Record<(typeof KINDS)[number], string> = {
  test: "each must be shown by a test that passes",
  manual: "a person must sign each one off, in a terminal",
};

// What a person sees before approving: the criteria by kind, with a count of each (TD-38 item 3).
function approvalLines(file: StoryFile, check: ApprovalCheck, gatesDate: string): string[] {
  const { id, type, title, criteria, status } = file.story;
  const lines = [`${id}, a ${type}: ${title}`];
  if (check.state === "stale") lines.push(`Its approval is out of date: ${staleWhy(check)}.`);
  else if (status === "Approved" && check.state === "none")
    lines.push("Its status says Approved, and no approval is recorded in it.");
  const count = (kind: string) => criteria.filter((criterion) => criterion.kind === kind).length;
  const plural = criteria.length === 1 ? "criterion" : "criteria";
  lines.push(
    "",
    `${criteria.length} acceptance ${plural}: ${KINDS.map((kind) => `${count(kind)} ${kind}`).join(", ")}.`,
  );
  const width = Math.max(...criteria.map((criterion) => criterion.id.length));
  for (const kind of KINDS) {
    const these = criteria.filter((criterion) => criterion.kind === kind);
    if (these.length === 0) continue;
    lines.push("", `${these.length} ${kind}: ${KIND_SAYS[kind]}.`);
    for (const criterion of these) lines.push(`  ${criterion.id.padEnd(width)}  ${criterion.text}`);
  }
  if (count("test") === criteria.length)
    lines.push("", "Every criterion is a test, so no person looks at the result before Done.");
  lines.push(
    "",
    `Approving locks these criteria, their kinds and the type, with the gates approved on ${gatesDate}. ` +
      "Changing any of them later needs a new approval.",
    "",
  );
  return lines;
}

// Shows a story's criteria by kind and, when a person confirms at a terminal, writes the approval into its file.
function storyApprove(args: string[], io: Io): number {
  const { id } = storyArgs("approve", args);
  const root = projectRoot(io, "story approve");
  if (!root) return EXIT.failed;
  const file = findStory(root, id);
  const { story } = file;
  if (story.status === "Done") throw new LedgerError(`${id} is Done, and a story that is Done is not approved again.`);
  if (story.criteria.length === 0)
    throw new LedgerError(
      `${id} has no acceptance criteria, so there is nothing to approve. Add rows to the table in ${file.path}.`,
    );
  const { gates } = readConfig(root);
  const hash = gatesHash(gates);
  const check = checkApproval(story, hash);
  if (story.status === "Approved" && check.state === "current") {
    io.out(`${id} is approved already, since ${check.approval.date}. Nothing to do.`);
    return EXIT.ok;
  }
  const gatesApproved = approvedGates(root, gates, hash);
  if (needsPerson(io, "story approve", "approving a story", `story approve ${id}`)) return EXIT.failed;

  for (const line of approvalLines(file, check, gatesApproved.date)) io.out(line);
  if (!saidYes(io.ask(`Approve ${id}? [y/N] `))) {
    io.out("Nothing was approved.");
    return EXIT.failed;
  }

  return withProject(root, "story approve", (recovered) => {
    reportRecovery(io, recovered);
    // What is approved must be what was shown: the same file, and the same gates, still approved.
    const now = findStory(root, id);
    if (now.path !== file.path || now.text !== file.text) {
      io.err(
        `doggo-stack story approve: ${file.path} changed while it was on screen. Nothing was approved. ` +
          `Run "doggo-stack story approve ${id}" again.`,
      );
      return EXIT.failed;
    }
    const gatesNow = readConfig(root).gates;
    if (gatesHash(gatesNow) !== hash || readApprovals(root).gates?.hash !== hash) {
      io.err(
        "doggo-stack story approve: the gates changed while the story was on screen. Nothing was approved. " +
          `Run "doggo-stack story approve ${id}" again.`,
      );
      return EXIT.failed;
    }
    const approval = { spec: specHash(story), gates: hash, date: today() };
    const content = setApproval(setStatus(file.text, file.path, "Approved"), file.path, approval);
    applyTransaction(root, "story approve", { writes: [{ path: file.path, content, expect: file.text }] });
    io.out(`Approved ${id}. ${file.path} now records the approval: commit it with the story.`);
    io.out(`Next: start it with "doggo-stack story start ${id}".`);
    return EXIT.ok;
  });
}

// ---------------------------------------------------------------- start

// Refuses a story that a person has not approved as it reads now, with what to do.
function requireApproval(story: Story, gates: string): void {
  const { id, status } = story;
  if (status === "Done") throw new LedgerError(`${id} is Done.`);
  const again = `Approve it in a terminal with "doggo-stack story approve ${id}".`;
  if (status === "Draft") throw new LedgerError(`${id} is in Draft, and only an approved story can start. ${again}`);
  const check = checkApproval(story, gates);
  if (check.state === "none") throw new LedgerError(`${id} says Approved, and no approval is recorded in it. ${again}`);
  if (check.state === "stale") throw new LedgerError(`${id}'s approval is out of date: ${staleWhy(check)}. ${again}`);
}

const blockedWhy = (id: string, checkpoint: Checkpoint) => {
  const blocked = checkpoint.blocked;
  if (!blocked) return "";
  return `${id} is blocked: ${blocked.reason} What to do: ${blocked.do} Once that is done, a person unblocks it with "doggo-stack story unblock ${id}".`;
};

// Records the start of an approved story: the fingerprint, the hash of every file, and its phase (TD-36, TD-37).
// What was there at the start is what Done later compares against, so a start is never recorded twice.
function storyStart(args: string[], io: Io): number {
  const { id } = storyArgs("start", args);
  const root = projectRoot(io, "story start");
  if (!root) return EXIT.failed;
  return withProject(root, "story start", (recovered) => {
    reportRecovery(io, recovered);
    const { story } = findStory(root, id);
    requireApproval(story, gatesHash(readConfig(root).gates));
    const checkpoint = checkpointOf(root, id);
    if (checkpoint.blocked) throw new LedgerError(blockedWhy(id, checkpoint));
    const started = startedStory(root);
    if (started?.story.id === id && checkpoint.start) {
      io.out(`${id} is started already, since ${checkpoint.start.at}. Nothing was changed.`);
      return EXIT.ok;
    }
    if (started)
      throw new LedgerError(
        `${started.story.id} is started, and one story is worked on at a time. Take it to Done before starting ${id}.`,
      );
    const now = takeFingerprint(root);
    const start = { fingerprint: now.fingerprint, files: now.files, at: new Date().toISOString() };
    applyTransaction(root, "story start", {
      writes: [checkpointChange({ ...checkpoint, phase: "start", start }), now.cache],
    });
    const count = now.files.size === 1 ? "1 file" : `${now.files.size} files`;
    io.out(
      `Started ${id}. The content of the project's ${count} is recorded, so that Done can tell what the story changed.`,
    );
    io.out(
      story.type === "feature" || story.type === "fix"
        ? `Next: write its tests, name them in its "tests" field, and run "doggo-stack gate --red" to see them fail before the code is written.`
        : `Next: make the change, then run "doggo-stack gate". A ${story.type} needs no failing tests first.`,
    );
    return EXIT.ok;
  });
}

// ---------------------------------------------------------------- block and unblock

// A blocker's reason, or what to do, from its option.
function blockerText(values: Map<string, string>, option: string): string {
  const value = values.get(option);
  if (value === undefined)
    throw new UsageError(
      'doggo-stack story block: say why, and what a person should do, for example: doggo-stack story block S-001 --reason "The API key is missing." --do "Add it to .env."',
    );
  const problem = blockerTextProblem(value);
  if (problem) throw new UsageError(`doggo-stack story block: ${option} ${problem}.`);
  return value.trim();
}

// Records why a story cannot go on, and what a person should do. Nothing else in the checkpoint changes.
// An agent may block a story, so no terminal is needed.
function storyBlock(args: string[], io: Io): number {
  const { id, values } = storyArgs("block", args, ["--reason", "--do"]);
  const reason = blockerText(values, "--reason");
  const todo = blockerText(values, "--do");
  const root = projectRoot(io, "story block");
  if (!root) return EXIT.failed;
  return withProject(root, "story block", (recovered) => {
    reportRecovery(io, recovered);
    const { story } = findStory(root, id);
    if (story.status === "Done") throw new LedgerError(`${id} is Done, so there is nothing to block.`);
    const checkpoint = checkpointOf(root, id);
    if (checkpoint.blocked)
      throw new LedgerError(`${blockedWhy(id, checkpoint)} A blocker is not replaced, so the first reason is kept.`);
    const blocked = { reason, do: todo, at: new Date().toISOString() };
    applyTransaction(root, "story block", { writes: [checkpointChange({ ...checkpoint, blocked })] });
    io.out(`Blocked ${id}: ${reason}`);
    io.out(`What a person should do: ${todo}`);
    io.out(`Once that is done, a person unblocks it in a terminal with "doggo-stack story unblock ${id}".`);
    return EXIT.ok;
  });
}

// Clears a story's blocker when a person confirms at a terminal. A block is for a person to look at, whether an agent
// or a limit set it, so an agent cannot clear it. Nothing else in the checkpoint changes.
function storyUnblock(args: string[], io: Io): number {
  const { id } = storyArgs("unblock", args);
  const root = projectRoot(io, "story unblock");
  if (!root) return EXIT.failed;
  findStory(root, id);
  const shown = checkpointOf(root, id).blocked;
  if (!shown) {
    io.out(`${id} is not blocked. Nothing to do.`);
    return EXIT.ok;
  }
  io.out(`${id} is blocked, since ${shown.at}: ${shown.reason}`);
  io.out(`What a person should do: ${shown.do}`);
  if (needsPerson(io, "story unblock", "unblocking a story", `story unblock ${id}`)) return EXIT.failed;
  if (!saidYes(io.ask(`Is that done? Unblock ${id}? [y/N] `))) {
    io.out("Nothing was changed.");
    return EXIT.failed;
  }
  return withProject(root, "story unblock", (recovered) => {
    reportRecovery(io, recovered);
    const checkpoint = checkpointOf(root, id);
    const now = checkpoint.blocked;
    if (!now || now.reason !== shown.reason || now.do !== shown.do || now.at !== shown.at) {
      io.err(
        `doggo-stack story unblock: the blocker of ${id} changed while it was on screen. Nothing was changed. ` +
          `Run "doggo-stack story unblock ${id}" again.`,
      );
      return EXIT.failed;
    }
    applyTransaction(root, "story unblock", { writes: [checkpointChange({ ...checkpoint, blocked: null })] });
    io.out(`Unblocked ${id}. Nothing else was changed.`);
    return EXIT.ok;
  });
}
