// The preconditions of an unattended run (S-034, TD-35 item 1). `story start --loop --mode unattended` arms nothing
// while one of them fails, and `doctor --unattended` reports the same list (S-036). A loop armed in human in the loop
// mode does not ask them: a person is there.
import { standing } from "../core/capabilities.ts";
import { uncommitted } from "../core/detect.ts";
import { adapters } from "./adapters.ts";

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

// Every precondition this module checks that fails, in the order a person would see to them.
export function unattendedRefusals(root: string): Refusal[] {
  const tree = cleanTree(root);
  return [...(tree ? [tree] : []), ...agentReady()];
}

export const refusalText = (refusals: Refusal[]) =>
  refusals.map((refusal) => `${refusal.reason[0]?.toUpperCase()}${refusal.reason.slice(1)}. ${refusal.todo}`).join(" ");
