// What the commands have in common.
import { ApprovalsError } from "../../core/approvals.ts";
import { desiredOps } from "../../core/bundle.ts";
import { ConfigError, configSeed, type Proposal, propose } from "../../core/config.ts";
import { loadContent } from "../../core/content.ts";
import { type Detection, MIN_NODE_MAJOR } from "../../core/detect.ts";
import { FingerprintError } from "../../core/fingerprint.ts";
import { ChangedOnDiskError, JournalError, LockHeldError, type Recovery, UnsafePathError } from "../../core/fsx.ts";
import { LedgerError } from "../../core/ledger.ts";
import { ManifestError, SchemaTooNewError } from "../../core/manifest.ts";
import { type Plan, planInstall } from "../../core/plan.ts";
import { runtimeBytes } from "../../core/runtime.ts";
import { StoryError } from "../../core/story.ts";
import { adapters } from "../adapters.ts";
import type { Io } from "../io.ts";

// Errors that say plainly what is wrong, thrown before anything is changed. Anything else is a bug and keeps its trace.
const EXPECTED = [
  LockHeldError,
  UnsafePathError,
  JournalError,
  ChangedOnDiskError,
  ManifestError,
  SchemaTooNewError,
  ConfigError,
  ApprovalsError,
  StoryError,
  LedgerError,
  FingerprintError,
];
export const isExpected = (error: unknown): error is Error => EXPECTED.some((kind) => error instanceof kind);

// Everything this version installs in this project. The config it would write is made for the project (S-011).
export const shippedOps = (root: string, proposal: Proposal = propose(root)) =>
  desiredOps(adapters, loadContent(), runtimeBytes(), configSeed(proposal.gates, proposal.workspace));

// Why a command cannot run here at all, or null when it can.
export function cannotRun(command: string, found: Detection): string | null {
  if (found.git === "not-installed")
    return `doggo-stack ${command}: git was not found on this machine. DOGGO Stack needs git. Install it, then try again.`;
  if (!found.root)
    return (
      `doggo-stack ${command}: this folder is not inside a git repository.\n` +
      `DOGGO Stack relies on git to show you what it changed and to undo it. Run "git init" first, then "doggo-stack ${command}" again.`
    );
  if (!found.node.ok)
    return `doggo-stack ${command}: DOGGO Stack needs Node ${MIN_NODE_MAJOR} or later, and this is Node ${found.node.version}. Nothing was changed.`;
  return null;
}

// Tells the person that an interrupted run was found and undone (TD-39, item 1).
export function reportRecovery(io: Io, recovered: Recovery | null): void {
  if (!recovered) return;
  io.out(
    `Note: an earlier "${recovered.command}" was interrupted here. The project was put back as it was before that run.`,
  );
  if (recovered.conflicts.length > 0) {
    // Nothing else keeps this list (TD-45): the files themselves are the record, and doctor notes any in DOGGO Stack's way.
    io.out(
      `These files were changed after it, so they were left as they are, and may still hold some of what it wrote: ${recovered.conflicts.join(", ")}. Check each one and keep only what you want.`,
    );
  }
}

// The record of an install whose manifest is lost, worked out from what this version ships (TD-39, item 5).
// Null when nothing of DOGGO Stack's is found.
export function rebuildRecord(root: string): Plan | null {
  const plan = planInstall(root, shippedOps(root), null, "rebuild");
  return plan.manifest.entries.length > 0 ? plan : null;
}

// Files at DOGGO Stack's paths that a rebuild did not take for DOGGO Stack's.
export const notOurs = (plan: Plan) =>
  plan.items.filter((item) => item.action === "collision" || item.action === "skip");
