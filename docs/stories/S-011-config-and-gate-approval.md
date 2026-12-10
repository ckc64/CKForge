---
id: S-011
title: "Project config: gates proposed at `init` and approved by hash"
type: feature
feature: gates
after: []
priority: 1
tests: [test/unit/config.test.ts, test/e2e/init-gates.test.ts, test/e2e/gate-approve.test.ts]
status: Done
---

## Story
As a developer I want DOGGO Stack to propose the checks it will run, and to need my say before they change, so that an agent cannot quietly weaken what passing means.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `.doggo-stack/config.json` is read against a strict schema: gates in order, each with a command and a time limit, the workspace, test and sensitive paths, and the loop settings with their defaults. A wrong value is refused with the field and what is wrong | test |
| AC-2 | `init` proposes gates from the `test` and `lint` scripts of a Node project and shows them in the plan. Where it finds none, it proposes none, and the plan says how to add them | test |
| AC-3 | Confirming the plan in a terminal approves the gates it showed and records their hash. With `--yes` the gates are written but not approved, and the output says to run `gate approve` | test |
| AC-4 | `gate approve` shows how the gates differ from the approved ones, and records the new hash only when a person confirms in a terminal. Without a terminal it refuses and changes nothing | test |
| AC-5 | The workspace is `docs`, or `docs/doggo-stack` when `docs/stories` or `docs/memory` already has content, and the plan says which | test |

## Notes
- Milestone M2. Serves exit criterion 8.
- TD-24, TD-35 item 2 and TD-37 item 1. The config stays seeded: `init` writes it once, and then it is the project's.
- The approved hash is kept in `.doggo-stack/approvals.json`, a committed file that only the CLI writes. The guard covers it from M3a, and `uninstall` removes it with the rest of DOGGO Stack's state (TD-46).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
