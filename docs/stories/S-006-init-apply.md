---
id: S-006
title: "`init` applies the plan"
type: feature
feature: installer
after: [S-005]
priority: 1
tests: [test/e2e/init.test.ts, test/e2e/init-interrupt.test.ts]
status: Done
---

## Story
As a developer I want `npx doggo-stack init` to add DOGGO Stack beside what I already have so that my project gains the toolkit and loses nothing.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | On every fixture `init --yes` creates exactly the planned files. Every file that existed before is byte identical | test |
| AC-2 | Without `--yes` nothing is written until the person confirms. Declining writes nothing | test |
| AC-3 | A second `init` changes nothing | test |
| AC-4 | A file already at a DOGGO Stack target path is never overwritten. The run reports it, and skips it or stops | test |
| AC-5 | The runtime is copied to `.doggo-stack/bin/doggo-stack.mjs` and its hash is in the manifest | test |
| AC-6 | On a dirty working tree `init` says so before it asks, and touches only its own paths | test |
| AC-7 | On a repo with an older DOGGO Stack install `init` changes nothing and points to `update` | test |
| AC-8 | Interrupted after any single write, the next command returns the repo to the old state or the new state | test |

## Notes
- Milestone M1. Covers exit criteria 2, 3, 4 and 7.
- Entries merged into the user's own files are S-007. `update` itself is built in M4.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
