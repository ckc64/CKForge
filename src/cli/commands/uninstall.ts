// `ckforge uninstall`: remove what CKForge put in, and only that (S-008).
import { RUNTIME_PATH } from "../../core/bundle.ts";
import { detect } from "../../core/detect.ts";
import { withProject } from "../../core/fsx.ts";
import { commit, type Manifest, readManifest } from "../../core/manifest.ts";
import { planUninstall, type Removal } from "../../core/remove.ts";
import { adapters } from "../adapters.ts";
import { EXIT, type Io, parseFlags, saidYes } from "../io.ts";
import { cannotRun, notOurs, rebuildRecord, reportRecovery } from "./shared.ts";

function show(io: Io, removal: Removal): void {
  const width = Math.max(...removal.items.map((item) => item.path.length));
  io.out("");
  for (const item of removal.items) {
    io.out(`  ${item.action.padEnd(8)} ${item.path.padEnd(width)}  ${item.class.padEnd(7)}  ${item.note}`.trimEnd());
  }
  io.out("");
  io.out("  The manifest goes too, and so do the folders CKForge made, where they are left empty.");
  io.out("");
}

export function uninstall(args: string[], io: Io): number {
  const flags = parseFlags("uninstall", args, ["--purge", "--yes"]);
  let found = detect(io.cwd, adapters, io.nodeVersion);
  const blocked = cannotRun("uninstall", found);
  if (blocked || !found.root) {
    io.err(blocked ?? "");
    return EXIT.failed;
  }
  const root = found.root;

  // Recover first: an interrupted run is undone before anything is planned on top of it.
  if (found.interrupted) {
    reportRecovery(
      io,
      withProject(root, "uninstall", (recovered) => recovered),
    );
    found = detect(io.cwd, adapters, io.nodeVersion);
  }
  if (found.install.state === "newer" || found.install.state === "unreadable") {
    io.err(`ckforge uninstall: ${found.install.why}`);
    return EXIT.failed;
  }

  // With no manifest, what is CKForge's is worked out from what this version ships, as doctor --repair does (TD-39).
  const record = (): Manifest | null => readManifest(root) ?? rebuildRecord(root)?.manifest ?? null;
  const manifest = record();
  if (!manifest) {
    io.out("CKForge is not installed in this project. Nothing to do.");
    return EXIT.ok;
  }
  const rebuilt = found.install.state === "none" ? rebuildRecord(root) : null;
  if (rebuilt) {
    io.out(
      "The manifest is missing, so CKForge worked out what is its own from what this version ships. " +
        "Files at its paths that do not match are treated as yours and kept.",
    );
  }

  io.out(`CKForge ${manifest.runtime} will be taken out of ${root}`);
  show(io, planUninstall(root, manifest, { purge: false }));
  if (!flags.has("--yes") && !saidYes(io.ask("Remove CKForge from this project? [y/N] "))) {
    io.out("Nothing was removed.");
    return EXIT.failed;
  }

  // A purge deletes files that hold the person's own work. It is asked for by name, every time.
  let purge = false;
  if (flags.has("--purge")) {
    const theirs = planUninstall(root, manifest, { purge: true }).items.filter((item) => item.purged);
    if (theirs.length > 0) {
      io.out(`--purge also deletes what you made yourself: ${theirs.map((item) => item.path).join(", ")}`);
      if (!saidYes(io.ask("Delete these too? They cannot be brought back by CKForge. [y/N] "))) {
        io.out("Nothing was removed.");
        return EXIT.failed;
      }
      purge = true;
    }
  }

  // Under the lock the plan is made again from what is on disk now. If that is not what was shown, nothing is removed.
  const shown = JSON.stringify(planUninstall(root, manifest, { purge }).items);
  const done = withProject(root, "uninstall", () => {
    const current = record();
    if (!current) return null;
    const fresh = planUninstall(root, current, { purge });
    if (JSON.stringify(fresh.items) !== shown) return null;
    commit(root, "uninstall", fresh.tx, null);
    return fresh;
  });
  if (!done) {
    io.err(
      'ckforge uninstall: the project changed while the list was on screen. Nothing was removed. Run "ckforge uninstall" again.',
    );
    return EXIT.failed;
  }

  io.out("CKForge was taken out of this project.");
  for (const item of rebuilt ? notOurs(rebuilt) : []) io.out(`Kept: ${item.path} (${item.note}).`);
  for (const item of done.items.filter((entry) => entry.action === "keep")) {
    const calls = item.class === "merged" && item.note.includes("was changed");
    const next = calls
      ? `It still calls ${RUNTIME_PATH}, which is gone now: remove the entry by hand.`
      : "It is yours now: delete it yourself if you do not need it.";
    io.out(`Kept: ${item.path} (${item.note}). ${next}`);
  }
  return EXIT.ok;
}
