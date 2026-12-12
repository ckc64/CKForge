// The bytes of the runtime: the one bundled file that `init` copies into a project (TD-06).
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { RUNTIME_PATH } from "./command.ts";

declare const __DOGGO_STACK_VERSION__: string | undefined;

// Whether the copy that is running is the project's own pinned runtime, which holds no version but its own.
export function runsPinned(root: string): boolean {
  if (typeof __DOGGO_STACK_VERSION__ !== "string") return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(join(root, RUNTIME_PATH));
  } catch {
    return false;
  }
}

export function runtimeBytes(): Uint8Array {
  // Bundled, this module is part of the runtime file, so the file that is running is the one to copy.
  if (typeof __DOGGO_STACK_VERSION__ === "string") return readFileSync(fileURLToPath(import.meta.url));
  // Run from source, as the tests do, the built bundle stands in.
  return readFileSync(fileURLToPath(new URL("../../dist/doggo-stack.mjs", import.meta.url)));
}
