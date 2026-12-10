---
id: S-007
title: "Merged entries in the user's own files"
type: feature
feature: installer
after: [S-006]
priority: 1
tests: [test/unit/merge-settings.test.ts, test/unit/merge-gitignore.test.ts, test/unit/merge-generated.test.ts, test/e2e/init-merge.test.ts]
status: Done
---

## Story
As a developer with my own hooks and ignore rules I want DOGGO Stack to add its entries without disturbing mine so that my setup keeps working exactly as before.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | A hook entry is added to an existing `.claude/settings.json`. The user's own hooks, key order and formatting are unchanged | test |
| AC-2 | An existing `.gitignore` gains one marked block for `.doggo-stack/local/` and keeps every line it had | test |
| AC-3 | When either file does not exist, it is created with only DOGGO Stack's entry | test |
| AC-4 | Each entry can be recognised without the manifest: the hook entry by the runtime path in its command, the block by its marker | test |
| AC-5 | Running `init` again adds nothing twice | test |
| AC-6 | A settings file that cannot be parsed is not touched. `init` reports it and skips the merge | test |

## Notes
- Milestone M1. Covers the merged part of exit criterion 2.
- TD-39, item 3. This is the delicate part of TD-05.
- Decision point at the end of M1: if this merge cannot be made reliably reversible, hooks move to a plugin (ROADMAP).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
