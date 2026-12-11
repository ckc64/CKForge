// The preconditions of an unattended run (S-034, TD-35 item 1). `story start --loop --mode unattended` arms nothing
// while one of them fails, and `doctor --unattended` reports the same list (S-036). A loop armed in human in the loop
// mode does not ask them: a person is there.
//
// The hooks an unattended run relies on are checked again at `next` and at `story done` while it is armed (S-035).
import { RUNTIME_PATH } from "../core/bundle.ts";
import { standing } from "../core/capabilities.ts";
import { installState, uncommitted } from "../core/detect.ts";
import { checkInstall } from "../core/health.ts";
import { MANIFEST_PATH, readManifest } from "../core/manifest.ts";
import { type RouterState, readRouterState } from "../core/router.ts";
import { adapters, agentSettings } from "./adapters.ts";

// Why an unattended run cannot start, and what a person does about it.
export interface Refusal {
  reason: string;
  todo: string;
}

// How many changed files a refusal names before it counts the rest.
const NAMED = 10;

// The working tree is clean, so that everything the run changes is its own work (TD-35 item 6).
export function cleanTree(root: string): Refusal | null {
  const changed = uncommitted(root);
  if (changed === null)
    return {
      reason: "git could not say whether the working tree has changes that are not committed",
      todo: 'Check that "git status" works here.',
    };
  if (changed.length === 0) return null;
  const named = changed.slice(0, NAMED).join(", ");
  const rest = changed.length > NAMED ? `, and ${changed.length - NAMED} more` : "";
  return {
    reason: `the working tree has changes that are not committed: ${named}${rest}`,
    todo: "Commit them or stash them, so that everything the run changes is its own work.",
  };
}

// The agent has every capability in its table, which unattended mode needs (TD-51 item 3). Its version is asked
// here and in doctor only, so other commands pay nothing for it.
export function agentReady(): Refusal[] {
  const refusals: Refusal[] = [];
  for (const adapter of adapters) {
    const installed = adapter.version();
    if (installed === null) {
      refusals.push({
        reason: `${adapter.name} was not found, or did not say its version, so what it can do cannot be checked`,
        todo: `Check that ${adapter.name} runs here and says its version.`,
      });
      continue;
    }
    const lacking = adapter.capabilities().filter((capability) => standing(capability, installed) !== "has");
    if (lacking.length === 0) continue;
    const needed = lacking
      .map((capability) => capability.since)
      .filter((since): since is string => since !== null)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .at(-1);
    refusals.push({
      reason:
        `${adapter.name} ${installed} lacks what unattended mode needs: ` +
        lacking
          .map((capability) =>
            capability.since === null
              ? `${capability.name}, whose first version is not on record`
              : `${capability.name}, from ${capability.since}`,
          )
          .join("; "),
      todo: needed
        ? `Update ${adapter.name} to ${needed} or later.`
        : `Check ${adapter.name} with "doggo-stack doctor".`,
    });
  }
  return refusals;
}

// DOGGO Stack's hook entries, its permission rules and its runtime, as `doctor` checks them (TD-50 item 43), so the two
// never disagree, and any of the agent's settings files in the project that turns every hook off (S-035). The other
// files of the install are doctor's to report: a run does not rely on them to be guarded.
export function hookProblems(root: string): Refusal[] {
  const install = installState(root);
  if (install.state === "none")
    return [{ reason: "DOGGO Stack is not installed here, so none of its hooks are", todo: 'Run "doggo-stack init".' }];
  if (install.state === "newer")
    return [{ reason: install.why.replace(/\.$/, ""), todo: "Use that newer DOGGO Stack here." }];
  const manifest = install.state === "unreadable" ? null : readManifest(root);
  if (!manifest)
    return [
      {
        reason: `the manifest at ${MANIFEST_PATH} cannot be read, so DOGGO Stack's hooks cannot be checked`,
        todo: 'Run "doggo-stack doctor --repair". It rebuilds the manifest.',
      },
    ];
  const settings = new Set(agentSettings);
  const relied = manifest.entries.filter(
    (entry) => entry.path === RUNTIME_PATH || (entry.class === "merged" && settings.has(entry.path)),
  );
  const findings = [
    ...checkInstall(root, { ...manifest, entries: relied }),
    ...adapters.flatMap((adapter) => adapter.hooksOff(root)),
  ];
  return findings.map((finding) => ({ reason: finding.text, todo: finding.next }));
}

// Every precondition this module checks that fails, in the order a person would see to them.
export function unattendedRefusals(root: string): Refusal[] {
  const tree = cleanTree(root);
  return [...(tree ? [tree] : []), ...agentReady(), ...hookProblems(root)];
}

// The router's state, with the hook check while an unattended run is armed and still going (S-035): `next`, the
// stop gate and `status` all answer from it, so they agree. Core reads no agent's settings, so the check is made here.
export function routerState(root: string): RouterState {
  const state = readRouterState(root, agentSettings);
  if (state.loop.state !== "armed" || state.loop.mode !== "unattended" || state.loop.stopped) return state;
  const problems = hookProblems(root);
  return problems.length > 0 ? { ...state, unguarded: refusalText(problems) } : state;
}

// What `story start --loop` and `story done` print in human in the loop mode, where a person is watching and the
// CLI checks Done whatever the hooks do, so the hooks' problems are a warning (TD-51 item 4).
export function hookWarning(problems: Refusal[]): string[] {
  if (problems.length === 0) return [];
  return [
    "Warning: DOGGO Stack's hooks are not all in place, so this run is not guarded as it should be:",
    ...problems.map((problem) => `  - ${refusalText([problem])}`),
    'Run "doggo-stack doctor" to see the install as a whole. An unattended run would refuse to start or go on.',
  ];
}

export const refusalText = (refusals: Refusal[]) =>
  refusals.map((refusal) => `${refusal.reason[0]?.toUpperCase()}${refusal.reason.slice(1)}. ${refusal.todo}`).join(" ");
