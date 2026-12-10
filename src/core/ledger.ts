// The ledger: a project's story files, in one folder, `stories` inside the workspace. It only reads.
import { type Dirent, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readConfig } from "./config.ts";

export const storiesFolder = (root: string) => `${readConfig(root).paths.workspace}/stories`;

const DELIMITER = /^---[ \t]*$/;

// The number in a file's `id` line, read loosely, so that a story that does not yet read as one keeps its number.
function frontMatterNumber(text: string): number | null {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (!DELIMITER.test(lines[0] ?? "")) return null;
  for (const line of lines.slice(1)) {
    if (DELIMITER.test(line)) break;
    const match = /^id[ \t]*:[ \t]*["']?S-(\d+)/.exec(line);
    if (match) return Number(match[1]);
  }
  return null;
}

// Every story number in use in the folder, from file names and from the ids inside the files.
// Any name that starts with a number counts, story or not, so a new story's file can never land on it.
export function takenNumbers(root: string, folder: string): number[] {
  let entries: Dirent[];
  try {
    entries = readdirSync(join(root, folder), { withFileTypes: true });
  } catch (error) {
    // No folder yet, or a file in its place, which the write will refuse.
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return [];
    throw error;
  }
  const numbers: number[] = [];
  for (const entry of entries) {
    const named = /^S-(\d+)/.exec(entry.name);
    if (named) numbers.push(Number(named[1]));
    // Only plain files are read. A link is never followed.
    if (entry.isFile() && entry.name.endsWith(".md")) {
      const inside = frontMatterNumber(readFileSync(join(root, folder, entry.name), "utf8"));
      if (inside !== null) numbers.push(inside);
    }
  }
  return numbers;
}
