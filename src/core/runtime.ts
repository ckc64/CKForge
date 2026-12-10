// The bytes of the runtime: the one bundled file that `init` copies into a project (TD-06).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

declare const __DOGGO_STACK_VERSION__: string | undefined;

export function runtimeBytes(): Uint8Array {
  // Bundled, this module is part of the runtime file, so the file that is running is the one to copy.
  if (typeof __DOGGO_STACK_VERSION__ === "string") return readFileSync(fileURLToPath(import.meta.url));
  // Run from source, as the tests do, the built bundle stands in.
  return readFileSync(fileURLToPath(new URL("../../dist/doggo-stack.mjs", import.meta.url)));
}
