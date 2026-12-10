// S-020, TD-48: the tool's earlier name is gone from the code, the content, the build, the tests and the documents.
// It stays where an install made under it is recognised, and in the records kept as they were written.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));

// Built from parts, so that this file does not hold what it looks for.
const EARLIER = new RegExp(["c", "k", "forge|\\bc", "kf-"].join(""), "i");

const FOLDERS = [".github", "content", "docs", "scripts", "src", "test"];
const TOP = [".gitignore", "biome.json", "package-lock.json", "package.json", "tsconfig.json"];

// The module that recognises an install made under the earlier name, and its test.
const RECOGNISE = new Set(["src/core/legacy.ts", "test/e2e/legacy.test.ts"]);

// Records kept as they were written, when the tool still had its earlier name (TD-48 item 9).
const KEPT = new Set([
  "docs/M1_REVIEW_PROMPT.md",
  "docs/OPEN_QUESTIONS.md",
  "docs/PHASE_1_REVIEW_PROMPT.md",
  "docs/TECHNICAL_DECISIONS.md",
  "docs/reference/ORIGINAL_BRIEF.md",
  "docs/stories/S-020-rename-to-doggo-stack.md",
]);

function files(): string[] {
  const found = [...TOP];
  for (const dir of FOLDERS) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true, recursive: true })) {
      if (entry.isFile()) found.push(relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"));
    }
  }
  return found.sort();
}

const holdsEarlier = (path: string): boolean => EARLIER.test(readFileSync(join(root, path), "utf8"));

test("the check itself catches the earlier name in any case, and its skill prefix", () => {
  assert.ok(EARLIER.test(["CK", "Forge"].join("")));
  assert.ok(EARLIER.test(["c", "kforge init"].join("")));
  assert.ok(EARLIER.test(["/c", "kf-build"].join("")));
  assert.ok(!EARLIER.test("doggo-stack init, and the doghouse skill"));
});

test("the earlier name appears nowhere in the code, content, build or tests but where an earlier install is recognised", () => {
  const code = files().filter((path) => !path.startsWith("docs/"));
  assert.ok(code.length >= 60, "the files were found");
  assert.deepEqual(
    code.filter((path) => !RECOGNISE.has(path) && holdsEarlier(path)),
    [],
  );
});

test("the documents use the new name, except the records kept as they were written", () => {
  const docs = files().filter((path) => path.startsWith("docs/"));
  assert.ok(docs.length >= 25, "the documents were found");
  assert.deepEqual(
    docs.filter((path) => !KEPT.has(path) && holdsEarlier(path)),
    [],
  );
  for (const path of KEPT) assert.ok(docs.includes(path), `${path} is still there`);
});
