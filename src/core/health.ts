// Whether what the manifest records is still in place (S-009). Only reads.
import { RUNTIME_PATH } from "./bundle.ts";
import { readProjectFile, UnsafePathError } from "./fsx.ts";
import { hashContent } from "./hash.ts";
import type { Manifest, MergedEntry } from "./manifest.ts";
import { type MergeOp, merge } from "./merge.ts";

// One thing that is wrong, and the one thing to do about it.
export interface Finding {
  text: string;
  next: string;
}

const INIT = 'Run "doggo-stack init" to put it back.';

function readText(root: string, path: string): { text: string | null; why: string | null } {
  try {
    const file = readProjectFile(root, path);
    if (!file) return { text: null, why: null };
    const text = file.content.toString("utf8");
    return Buffer.from(text, "utf8").equals(file.content) ? { text, why: null } : { text: null, why: "it is not text" };
  } catch (error) {
    if (error instanceof UnsafePathError) return { text: null, why: error.why };
    throw error;
  }
}

// Which of DOGGO Stack's entries in a file a finding is about, as a person finds it there (S-035).
function partName(op: MergeOp): string {
  if (op.format === "block") return `the block ${op.id}`;
  const where = op.pointer.join(".");
  return typeof op.value === "string" ? `${JSON.stringify(op.value)} in ${where}` : `the one in ${where}`;
}

function checkMerged(root: string, entry: MergedEntry): Finding[] {
  const { text, why } = readText(root, entry.path);
  if (why)
    return [
      {
        text: `${entry.path} cannot be checked: ${why}`,
        next: "Fix or replace the file. DOGGO Stack leaves it alone until then.",
      },
    ];
  if (text === null) return [{ text: `missing: ${entry.path}, which holds DOGGO Stack's entry`, next: INIT }];
  const findings: Finding[] = [];
  for (const part of entry.parts) {
    const result = merge(text, part.op);
    if (result.status === "added")
      findings.push({
        text: `DOGGO Stack's entry is missing from ${entry.path}: ${partName(part.op)}`,
        next: 'Run "doggo-stack init" to add it again.',
      });
    else if (result.status === "modified")
      findings.push({
        text: `DOGGO Stack's entry in ${entry.path} was changed: ${partName(part.op)}`,
        next: 'It is left as it is, by uninstall too. To get DOGGO Stack\'s entry back, delete the changed one and run "doggo-stack init".',
      });
    else if (result.status === "blocked")
      findings.push({
        text: `${entry.path} cannot be read: ${result.why}`,
        next: "Fix the file. DOGGO Stack leaves it alone until then.",
      });
  }
  return findings;
}

export function checkInstall(root: string, manifest: Manifest): Finding[] {
  const findings: Finding[] = [];
  for (const entry of manifest.entries) {
    if (entry.class === "merged") {
      findings.push(...checkMerged(root, entry));
      continue;
    }
    let content: Buffer | null;
    try {
      content = readProjectFile(root, entry.path)?.content ?? null;
    } catch (error) {
      if (!(error instanceof UnsafePathError)) throw error;
      findings.push({
        text: `${entry.path} cannot be checked: ${error.why}`,
        next: "Replace it with a plain file, or remove it.",
      });
      continue;
    }
    if (content === null) findings.push({ text: `missing: ${entry.path}`, next: INIT });
    else if (entry.class === "seeded" || hashContent(content) === entry.hash) continue;
    else if (entry.path === RUNTIME_PATH)
      findings.push({
        text: `the runtime ${entry.path} does not match its recorded hash, and hooks run this file`,
        next: `See what changed it with "git diff -- ${entry.path}", then delete it and run "doggo-stack init" to put the pinned copy back.`,
      });
    else
      findings.push({
        text: `modified: ${entry.path} differs from DOGGO Stack's copy`,
        next: 'It is kept as yours, by uninstall too. To get DOGGO Stack\'s copy back, delete it and run "doggo-stack init".',
      });
  }
  return findings;
}
