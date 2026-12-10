// What an install consists of: the content bundle handed to adapters, and the files core itself owns.
import type { Adapter, Bundle, FileOp, TaggedOp } from "./adapter.ts";

// The adapter id recorded for what core installs itself.
export const CORE = "core";
export const RUNTIME_PATH = ".doggo-stack/bin/doggo-stack.mjs";
export const CONFIG_PATH = ".doggo-stack/config.json";
// State that belongs to one machine: the lock, the journal and, later, checkpoints. Never committed.
export const LOCAL_STATE = ".doggo-stack/local/";

// The smallest config: every setting has its default, and there are no gates. `init` writes one made for the
// project instead, with the gates it proposes and the workspace it chose (S-011).
export const CONFIG_SEED = `${JSON.stringify({ schema: 1 }, null, 2)}\n`;

// Sorts shipped content into rules and skills. Keys look like "rules/<name>.md" and "skills/<name>/<file>".
export function buildBundle(content: Record<string, string>): Bundle {
  const bundle: Bundle = { runtime: RUNTIME_PATH, rules: [], skills: [], hooks: ["session.start"] };
  for (const key of Object.keys(content).sort()) {
    const text = content[key] ?? "";
    const [kind, name = "", ...rest] = key.split("/");
    if (kind === "rules" && rest.length === 0) bundle.rules.push({ name: name.replace(/\.md$/, ""), content: text });
    else if (kind === "skills" && rest.length > 0) {
      let skill = bundle.skills.find((item) => item.name === name);
      if (!skill) {
        skill = { name, files: [] };
        bundle.skills.push(skill);
      }
      skill.files.push({ path: rest.join("/"), content: text });
    }
  }
  return bundle;
}

export function coreOps(runtime: Uint8Array, config: string = CONFIG_SEED): FileOp[] {
  return [
    {
      kind: "file",
      path: RUNTIME_PATH,
      class: "managed",
      content: runtime,
      mode: 0o755,
      note: "the DOGGO Stack runtime that hooks call, pinned to this version",
    },
    { kind: "file", path: CONFIG_PATH, class: "seeded", content: config, note: "project settings for DOGGO Stack" },
    {
      kind: "merge",
      path: ".gitignore",
      id: "block:local-state",
      note: `one marked block that ignores ${LOCAL_STATE}`,
      op: { format: "block", id: "local-state", comment: "#", lines: [LOCAL_STATE] },
    },
  ];
}

// Everything this version installs, in the order it is shown: core's own files first, then each adapter's.
export function desiredOps(
  adapters: Adapter[],
  content: Record<string, string>,
  runtime: Uint8Array,
  config: string = CONFIG_SEED,
): TaggedOp[] {
  const bundle = buildBundle(content);
  return [
    ...coreOps(runtime, config).map((op) => ({ ...op, adapter: CORE })),
    ...adapters.flatMap((adapter) => adapter.render(bundle).map((op) => ({ ...op, adapter: adapter.id }))),
  ];
}
