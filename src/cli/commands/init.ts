// `ckforge init`: detect, plan, show, confirm, apply (S-005, S-006).
import { detect } from "../../core/detect.ts";
import { withProject } from "../../core/fsx.ts";
import { commit, readManifest, serializeManifest } from "../../core/manifest.ts";
import { type Plan, planInstall } from "../../core/plan.ts";
import { version } from "../../core/version.ts";
import { adapters } from "../adapters.ts";
import { EXIT, type Io, parseFlags, saidYes } from "../io.ts";
import { showPlan } from "../show.ts";
import { cannotRun, reportRecovery, shippedOps } from "./shared.ts";

// Two plans are the same when they would do the same and record the same.
const signature = (plan: Plan) => JSON.stringify(plan.items) + serializeManifest(plan.manifest);

export function init(args: string[], io: Io): number {
  const flags = parseFlags("init", args, ["--dry-run", "--yes"]);
  const dryRun = flags.has("--dry-run");
  let found = detect(io.cwd, adapters, io.nodeVersion);
  const blocked = cannotRun("init", found);
  if (blocked || !found.root) {
    io.err(blocked ?? "");
    return EXIT.failed;
  }
  const root = found.root;

  // Recover first: an interrupted run is undone before anything is planned on top of it.
  if (found.interrupted && dryRun) {
    io.out(
      `Note: an earlier "${found.interrupted.command}" was interrupted here. The next ckforge command that writes ` +
        "will first put the project back as it was. This preview shows the project as it is now.",
    );
  } else if (found.interrupted) {
    reportRecovery(
      io,
      withProject(root, "init", (recovered) => recovered),
    );
    found = detect(io.cwd, adapters, io.nodeVersion);
  }

  if (found.install.state === "newer" || found.install.state === "unreadable") {
    io.err(`ckforge init: ${found.install.why}`);
    return EXIT.failed;
  }
  if (found.install.state === "older") {
    io.err(
      `ckforge init: this project has CKForge ${found.install.version}, and this is ${version()}. Nothing was changed.\n` +
        'Moving an install to a newer version is the job of "ckforge update".',
    );
    return EXIT.failed;
  }

  const ops = shippedOps();
  const plan = planInstall(root, ops, readManifest(root));
  const agents = found.agents.filter((agent) => agent.found);
  io.out(`CKForge ${version()}, in ${root}`);
  io.out(
    agents.length > 0
      ? `Agent setup found: ${agents.map((agent) => `${agent.name} (${agent.paths.join(", ")})`).join("; ")}`
      : `No agent setup found yet. CKForge adds its files for: ${found.agents.map((agent) => agent.name).join(", ")}.`,
  );

  if (!plan.changes) {
    io.out(`CKForge ${version()} is already set up here. Nothing to do.`);
    return EXIT.ok;
  }
  showPlan(io, plan);

  if (plan.collisions.length > 0) {
    for (const item of plan.collisions) io.err(`ckforge init: ${item.path} is in the way (${item.note}).`);
    io.err(
      'CKForge never overwrites your files. Nothing was written. Move or rename what is in the way, then run "ckforge init" again.',
    );
    return EXIT.failed;
  }
  if (dryRun) {
    io.out('Dry run: nothing was written. Run "ckforge init" to apply this plan.');
    return EXIT.ok;
  }

  if (found.dirty) {
    io.out(
      "Note: this project has uncommitted changes. CKForge writes only the paths listed above. " +
        "Committing or stashing first keeps the install in a commit of its own.\n",
    );
  }
  if (!flags.has("--yes") && !saidYes(io.ask("Write these changes? [y/N] "))) {
    io.out("Nothing was written.");
    return EXIT.failed;
  }

  // Under the lock the plan is made again from what is on disk now. If that is not what was shown, nothing is written.
  const written = withProject(root, "init", () => {
    const fresh = planInstall(root, ops, readManifest(root));
    if (signature(fresh) !== signature(plan)) return null;
    return commit(root, "init", fresh.tx, fresh.manifest);
  });
  if (written === null) {
    io.err(
      'ckforge init: the project changed while the plan was on screen. Nothing was written. Run "ckforge init" again.',
    );
    return EXIT.failed;
  }

  io.out(`Done. CKForge ${version()} is set up: ${written.length} files written.`);
  for (const item of plan.items.filter((entry) => entry.action === "skip")) {
    io.out(`Skipped ${item.path}: ${item.note}.`);
  }
  io.out(
    'Commit these files so that everyone on the project gets the same setup. To take CKForge out again: "ckforge uninstall".',
  );
  return EXIT.ok;
}
