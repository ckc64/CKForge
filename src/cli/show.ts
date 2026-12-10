// How a plan is printed. One line per path: what happens, where, whose it is, and why.
import type { Action, Plan } from "../core/plan.ts";
import type { Io } from "./io.ts";

const WORDS: Record<Action, string> = {
  create: "create",
  merge: "merge",
  adopt: "record",
  keep: "ok",
  skip: "skip",
  collision: "STOP",
  absent: "absent",
};

const LEGEND: Record<string, string> = {
  managed: "CKForge's own files. CKForge updates and removes them, unless you change them.",
  seeded: "Created once, then yours. CKForge does not touch them again.",
  merged: "Your own file. CKForge adds one marked entry and leaves the rest as it is.",
};

export function showPlan(io: Io, plan: Plan): void {
  const width = Math.max(...plan.items.map((item) => item.path.length));
  io.out("");
  for (const item of plan.items) {
    io.out(`  ${WORDS[item.action].padEnd(7)} ${item.path.padEnd(width)}  ${item.class.padEnd(7)}  ${item.note}`);
  }
  io.out("");
  for (const [name, meaning] of Object.entries(LEGEND)) {
    if (plan.items.some((item) => item.class === name)) io.out(`  ${name.padEnd(7)}  ${meaning}`);
  }
  io.out("");
}
