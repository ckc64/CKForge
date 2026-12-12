// `npx doggo-stack@latest update`: bring an install to the version of the copy that is run (S-049). It replaces what is
// DOGGO Stack's and unchanged, and keeps what the person changed, with the new copy beside it to compare.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { RUNTIME_PATH } from "../../core/bundle.ts";
import { cli, named, npx } from "../../core/command.ts";
import { propose } from "../../core/config.ts";
import { detect } from "../../core/detect.ts";
import { UPDATE_DIR } from "../../core/evidence.ts";
import { withProject } from "../../core/fsx.ts";
import { pauseCommand } from "../../core/loop.ts";
import { commit, type Manifest, readManifest, serializeManifest } from "../../core/manifest.ts";
import { type Plan, planInstall } from "../../core/plan.ts";
import { runsPinned } from "../../core/runtime.ts";
import { version } from "../../core/version.ts";
import { adapters } from "../adapters.ts";
import { EXIT, type Io, parseFlags, saidYes } from "../io.ts";
import { counted, gateView, grouped, showPlan } from "../show.ts";
import { armedLoop, cannotRun, rebuildRecord, recoverFirst, shippedOps, signature } from "./shared.ts";

const MEMORY = /^(.+)(\/memory\/[^/]+)$/;

// What this version installs here. A memory file is known by its name, whatever folder it is in: one that the project
// has had is never made again in another, when the person moved the workspace, or deleted the config that names it.
function planUpdate(root: string, manifest: Manifest): Plan {
  const proposal = propose(root);
  const had = new Map<string, string>();
  for (const entry of manifest.entries) {
    const [, workspace = "", name = ""] = (entry.class === "seeded" && MEMORY.exec(entry.path)) || [];
    if (name) had.set(name, workspace);
  }
  // With no config, the folder is the one the install used, and not one chosen anew.
  const [workspace = proposal.workspace] = had.values();
  const ops = shippedOps(root, { ...proposal, workspace }).filter((op) => {
    if (op.kind !== "file" || op.class !== "seeded") return true;
    const [, folder, name = ""] = MEMORY.exec(op.path) ?? [];
    return !had.has(name) || had.get(name) === folder || existsSync(join(root, op.path));
  });
  return planInstall(root, ops, manifest, "update");
}

export function update(args: string[], io: Io): number {
  const flags = parseFlags("update", args, ["--dry-run", "--yes"]);
  const dryRun = flags.has("--dry-run");
  // However this copy was started, the next one to run is the newest there is.
  const again = npx("update", "latest");
  const refuse = (why: string) => {
    io.err(`${named("update")}: ${why}`);
    return EXIT.failed;
  };
  let found = detect(io.cwd, adapters, io.nodeVersion);
  const blocked = cannotRun("update", found);
  if (blocked || !found.root) {
    io.err(blocked ?? "");
    return EXIT.failed;
  }
  const root = found.root;
  if (runsPinned(root)) {
    io.out(`This is the project's own copy of DOGGO Stack, ${version()}, and it holds no other version.`);
    io.out(`To bring the project to a newer one, run "${again}" in a terminal. Nothing was changed.`);
    return EXIT.ok;
  }

  found = recoverFirst(io, "update", found, dryRun);
  if (found.install.state === "newer" || found.install.state === "unreadable") return refuse(found.install.why);
  const manifest = readManifest(root);
  if (!manifest)
    return refuse(
      rebuildRecord(root)
        ? `DOGGO Stack's files are here, and its manifest is missing. Nothing was changed. Run "${cli("doctor --repair")}" first.`
        : `DOGGO Stack is not set up in this project. Run "${cli("init")}" first.`,
    );
  const armed = armedLoop(root);
  if (armed)
    return refuse(`${armed}. Nothing was changed. Disarm it with "${pauseCommand()}", then run "${again}" again.`);

  const plan = planUpdate(root, manifest);
  // Nobody can tell the rules of a policy, or the folder of the memory files, from a config that cannot be read.
  const problem = gateView(root, propose(root)).problem;
  const unread = problem
    ? `${problem} So the permission rules and the memory files are left as they are. Fix it, then run "${again}" again.`
    : null;
  if (unread && !plan.changes && plan.collisions.length === 0) {
    io.out(`DOGGO Stack ${version()} is in place here, as far as can be told. Nothing was changed.`);
    io.out(unread);
    showKept(io, plan);
    return EXIT.failed;
  }
  if (!plan.changes && plan.collisions.length === 0) {
    io.out(`DOGGO Stack ${version()} is already in place here. Nothing to do.`);
    showKept(io, plan);
    return EXIT.ok;
  }
  io.out(`DOGGO Stack ${manifest.runtime} is set up in ${root}. This is ${version()}.`);
  showPlan(io, plan);
  if (plan.collisions.length > 0) {
    for (const item of plan.collisions) io.err(`${named("update")}: ${item.path} is in the way (${item.note}).`);
    io.err(
      `DOGGO Stack never overwrites your files. Nothing was written. Move or rename what is in the way, then run "${again}" again.`,
    );
    return EXIT.failed;
  }
  // The manifest will name this version, and a runtime refuses an install that is newer than itself.
  const older = manifest.runtime !== version();
  const keptRuntime = plan.items.some((item) => item.path === RUNTIME_PATH && item.copy !== undefined);
  if (older && keptRuntime)
    io.out(
      "The runtime is one you changed, so it would be kept, and its commands would refuse to run in an install that is " +
        `newer than it is. To have it replaced, delete ${RUNTIME_PATH} first, then run "${again}" again.`,
    );
  if (unread) io.out(unread);
  if (plan.stale.length > 0)
    io.out(`${UPDATE_DIR}/ holds copies from an earlier update. They go, with anything you wrote in them.`);
  if (dryRun) {
    io.out(`Dry run: nothing was written. Run "${again}" to apply this plan.`);
    return EXIT.ok;
  }
  if (found.dirty)
    io.out(
      "Note: this project has uncommitted changes. DOGGO Stack writes only the paths listed above. " +
        "Committing or stashing first keeps the update in a commit of its own.\n",
    );
  if (!flags.has("--yes") && !saidYes(io.ask("Write these changes? [y/N] "))) {
    io.out("Nothing was written.");
    return EXIT.failed;
  }

  // Under the lock the plan is made again from what is on disk now. If that is not what was shown, nothing is written.
  const written = withProject(root, "update", () => {
    const current = readManifest(root);
    if (!current || armedLoop(root)) return null;
    const fresh = planUpdate(root, current);
    if (signature(fresh) !== signature(plan)) return null;
    return commit(root, "update", fresh.tx, fresh.manifest);
  });
  if (written === null)
    return refuse(`the project changed while the plan was on screen. Nothing was written. Run "${again}" again.`);

  const versions = older ? `was updated from ${manifest.runtime} to ${version()}` : `${version()} was put right`;
  // In a fresh clone of an updated project, only the copies are missing, and git ignores those.
  const onlyCopies = (plan.tx.writes ?? []).every((write) => write.path.startsWith(`${UPDATE_DIR}/`));
  if (onlyCopies && serializeManifest(manifest) === serializeManifest(plan.manifest)) {
    io.out(`Done. The copies to compare are in ${UPDATE_DIR}/, which git ignores.`);
    showKept(io, plan);
    return EXIT.ok;
  }
  io.out(`Done. DOGGO Stack ${versions}.`);
  showKept(io, plan);
  io.out("Commit these files so that everyone on the project gets the same version.");
  return EXIT.ok;
}

// Each file the person changed, and what is there to compare it with.
function showKept(io: Io, plan: Plan): void {
  for (const { item, count } of grouped(plan.items.filter((entry) => entry.action === "skip" && !entry.theirs))) {
    const kept = `Kept: ${item.path} (${counted(item.note, count)}).`;
    if (item.copy === undefined) {
      io.out(kept);
      continue;
    }
    const next =
      item.path === RUNTIME_PATH
        ? "It is the runtime, so hooks still run it, and where it is an older version its commands, such as " +
          `"next", refuse to run until the new one is in. ` +
          `Delete it and run "${npx("update", version())}" to put the new one in.`
        : "Compare the two, and take what you want of it.";
    io.out(`${kept} This version's copy is ${item.copy}. ${next}`);
  }
}
