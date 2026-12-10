// S-001: the build is one readable file that runs on its own.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../../dist/", import.meta.url));
const bundle = fileURLToPath(new URL("../../dist/ckforge.mjs", import.meta.url));
const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));

test("the build produces exactly one file", () => {
  assert.deepEqual(readdirSync(dist), ["ckforge.mjs"]);
});

test("the bundle is not minified", () => {
  const text = readFileSync(bundle, "utf8");
  // An unminified esbuild bundle keeps a comment with each source file's path.
  assert.match(text, /^\/\/ src\/cli\/main\.ts$/m);
});

test("the bundle imports nothing but Node built ins", () => {
  const text = readFileSync(bundle, "utf8");
  const specifiers = [...text.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(specifiers.length > 0);
  assert.deepEqual(
    specifiers.filter((s) => !s?.startsWith("node:")),
    [],
  );
});

test("--version prints the package version", () => {
  const out = execFileSync(process.execPath, [bundle, "--version"], { encoding: "utf8" });
  assert.equal(out.trim(), pkg.version);
});

test("an unknown command fails with a hint and a non zero exit", () => {
  assert.throws(
    () => execFileSync(process.execPath, [bundle, "frobnicate"], { encoding: "utf8", stdio: "pipe" }),
    (error: { status: number; stderr: string }) => {
      assert.equal(error.status, 2);
      assert.match(error.stderr, /unknown command.*frobnicate/i);
      return true;
    },
  );
});
