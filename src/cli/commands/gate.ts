// `doggo-stack gate`: the checks every story must pass, set in the config (TD-27, TD-37, TD-46).
// S-011 adds `approve`. Running the gates, `--red` and the baseline join it in S-013.
import { APPROVALS_PATH, ApprovalsError, approvalsText, gatesHash, readApprovals } from "../../core/approvals.ts";
import { CONFIG_PATH } from "../../core/bundle.ts";
import { today } from "../../core/clock.ts";
import { type Gate, readConfig } from "../../core/config.ts";
import { detect } from "../../core/detect.ts";
import { applyTransaction, readProjectFile, withProject } from "../../core/fsx.ts";
import { adapters } from "../adapters.ts";
import { EXIT, type Io, parseFlags, saidYes, UsageError } from "../io.ts";
import { gateLines } from "../show.ts";
import { cannotRun, isExpected, reportRecovery } from "./shared.ts";

type Subcommand = (args: string[], io: Io) => number;

const subcommands: Record<string, Subcommand> = { approve: gateApprove };

export function gate(args: string[], io: Io): number {
  const [name, ...rest] = args;
  const names = Object.keys(subcommands).join(", ");
  if (name === undefined) throw new UsageError(`doggo-stack gate: say what to do. It takes: ${names}.`);
  const run = Object.hasOwn(subcommands, name) ? subcommands[name] : undefined;
  if (!run) throw new UsageError(`doggo-stack gate: unknown subcommand "${name}". It takes: ${names}.`);
  try {
    return run(rest, io);
  } catch (error) {
    if (!isExpected(error)) throw error;
    io.err(`doggo-stack gate ${name}: ${error.message}`);
    return EXIT.failed;
  }
}

// The gates as approved, and as they are now, line by line: kept lines, lines taken away (-) and lines added (+).
// Order is part of what is approved, so a gate that moved shows as taken away and added.
export function gateDiff(before: Gate[], after: Gate[]): string[] {
  const key = (gate: Gate) => JSON.stringify([gate.name, gate.command, gate.timeoutMinutes]);
  const a = before.map(key);
  const b = after.map(key);
  // The longest common subsequence, counted from the end.
  const common: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      const row = common[i] as number[];
      const below = common[i + 1] as number[];
      row[j] = a[i] === b[j] ? (below[j + 1] ?? 0) + 1 : Math.max(below[j] ?? 0, row[j + 1] ?? 0);
    }
  }
  const lines = gateLines([...before, ...after]);
  const shown = (side: "before" | "after", index: number) => lines[side === "before" ? index : before.length + index];
  const result: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      result.push(`    ${shown("after", j)}`);
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && (common[i + 1]?.[j] ?? 0) >= (common[i]?.[j + 1] ?? 0))) {
      result.push(`  - ${shown("before", i)}`);
      i += 1;
    } else {
      result.push(`  + ${shown("after", j)}`);
      j += 1;
    }
  }
  return result;
}

// Shows how the gates differ from the approved ones, and records their hash when a person confirms at a terminal.
function gateApprove(args: string[], io: Io): number {
  parseFlags("gate approve", args, []);
  const found = detect(io.cwd, adapters, io.nodeVersion);
  const problem = cannotRun("gate approve", found);
  if (problem) {
    io.err(problem);
    return EXIT.failed;
  }
  const install = found.install;
  if (install.state === "none") {
    io.err('doggo-stack gate approve: DOGGO Stack is not set up in this project. Run "doggo-stack init" first.');
    return EXIT.failed;
  }
  if (install.state === "newer" || install.state === "unreadable") {
    io.err(`doggo-stack gate approve: ${install.why}`);
    return EXIT.failed;
  }
  const root = found.root as string;
  if (!readProjectFile(root, CONFIG_PATH)) {
    io.err(
      `doggo-stack gate approve: ${CONFIG_PATH} is missing. Run "doggo-stack init" to put it back, then try again.`,
    );
    return EXIT.failed;
  }
  const { gates } = readConfig(root);
  if (gates.length === 0) {
    io.err(
      `doggo-stack gate approve: there are no gates in ${CONFIG_PATH} to approve. Add one under "gates", ` +
        'such as { "name": "test", "command": "npm test", "timeoutMinutes": 10 }, then run this again.',
    );
    return EXIT.failed;
  }

  // What the approval file holds now. One that cannot be read approves nothing, and approving writes a new one.
  let seen: string | null = null;
  let approved: { date: string; gates: Gate[]; hash: string } | null = null;
  let unreadable: string | null = null;
  try {
    const record = readApprovals(root);
    seen = record.text;
    approved = record.gates;
  } catch (error) {
    if (!(error instanceof ApprovalsError)) throw error;
    seen = readProjectFile(root, APPROVALS_PATH)?.content.toString("utf8") ?? null;
    unreadable = error.message;
  }
  const hash = gatesHash(gates);
  if (approved?.hash === hash) {
    io.out(`The gates in ${CONFIG_PATH} are approved already, since ${approved.date}. Nothing to do.`);
    return EXIT.ok;
  }

  if (approved) {
    io.out(`The gates in ${CONFIG_PATH} differ from the ones approved on ${approved.date}.`);
    io.out("Lines with - were approved and are gone or changed now. Lines with + are new, and not approved:");
  } else {
    if (unreadable) io.out(unreadable);
    io.out(`No gates are approved in this project yet. These are the gates in ${CONFIG_PATH}, in the order they run:`);
  }
  io.out("");
  for (const line of approved ? gateDiff(approved.gates, gates) : gateDiff([], gates)) io.out(line);
  io.out("");

  if (!io.terminal) {
    io.err(
      "doggo-stack gate approve: approving the gates needs a person at a terminal, and this is not one. Nothing was changed. " +
        'Run "doggo-stack gate approve" yourself, in a terminal.',
    );
    return EXIT.failed;
  }
  if (!saidYes(io.ask("Approve these gates? [y/N] "))) {
    io.out("Nothing was approved.");
    return EXIT.failed;
  }

  return withProject(root, "gate approve", (recovered) => {
    reportRecovery(io, recovered);
    // What was approved must be what was shown.
    if (gatesHash(readConfig(root).gates) !== hash) {
      io.err(
        'doggo-stack gate approve: the gates changed while they were on screen. Nothing was approved. Run "doggo-stack gate approve" again.',
      );
      return EXIT.failed;
    }
    const content = approvalsText({ hash, date: today(), gates });
    applyTransaction(root, "gate approve", { writes: [{ path: APPROVALS_PATH, content, expect: seen }] });
    io.out(`Approved. Stories can now be approved against these gates. Commit ${APPROVALS_PATH} with the config.`);
    return EXIT.ok;
  });
}
