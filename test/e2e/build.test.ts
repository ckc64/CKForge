// S-001: the build is one readable file that runs on its own.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../../dist/", import.meta.url));
const bundle = fileURLToPath(new URL("../../dist/doggo-stack.mjs", import.meta.url));
const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));

test("the build produces exactly one file", () => {
  assert.deepEqual(readdirSync(dist), ["doggo-stack.mjs"]);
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

// TD-04 allows two bundled libraries. Each one's licence goes with the file, as those licences ask.
test("the bundle holds only the libraries TD-04 allows, and carries the licence of each", () => {
  const text = readFileSync(bundle, "utf8");
  const bundled = new Set([...text.matchAll(/^\/\/ node_modules\/((?:@[^/]+\/)?[^/]+)\//gm)].map((m) => m[1]));
  assert.deepEqual([...bundled].sort(), ["js-yaml", "jsonc-parser"]);
  for (const name of bundled) {
    const meta = JSON.parse(readFileSync(new URL(`../../node_modules/${name}/package.json`, import.meta.url), "utf8"));
    assert.ok(text.includes(`\n${name} ${meta.version} (MIT)\n`), `the licence of ${name} is not in the bundle`);
  }
  assert.equal(text.match(/Permission is hereby granted, free of charge/g)?.length, 2);
});

test("--version prints the package version", () => {
  const out = execFileSync(process.execPath, [bundle, "--version"], { encoding: "utf8" });
  assert.equal(out.trim(), pkg.version);
});

test("an unknown command fails with a hint and a non zero exit", () => {
  // Names that every JavaScript object answers to are unknown commands too.
  for (const name of ["frobnicate", "constructor", "__proto__", "toString"]) {
    assert.throws(
      () => execFileSync(process.execPath, [bundle, name], { encoding: "utf8", stdio: "pipe" }),
      (error: { status: number; stderr: string }) => {
        assert.equal(error.status, 2, name);
        assert.match(error.stderr, new RegExp(`unknown command "${name}"`, "i"));
        return true;
      },
    );
  }
});
