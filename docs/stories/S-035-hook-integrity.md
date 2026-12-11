---
id: S-035
title: "The hook integrity check"
type: feature
feature: unattended
after: [S-034]
priority: 1
tests: [test/e2e/loop.test.ts, test/e2e/hooks.test.ts, test/unit/router.test.ts]
status: Approved
---

## Story
As a developer I want a run to check that DOGGO Stack's hooks are still in place before it relies on them, so that a run with its guard or its stop gate taken away is never taken for a guarded one.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | Arming an unattended loop arms nothing when one of DOGGO Stack's hook entries, its permission rules or its runtime is missing or changed, as `doctor` would report it. It names each one and what puts it right | test |
| AC-2 | It also arms nothing when either of the project's Claude Code settings files turns every hook off with `disableAllHooks` | test |
| AC-3 | While an unattended run is armed, `next` and `story done` check the same. While a check fails, `next` says `stop` with the reason, and the story is not closed | test |
| AC-4 | In human in the loop mode, arming and `story done` go on, and print a warning that names each problem and `doggo-stack doctor` | test |

## Notes
- Milestone M3b. Covers exit criterion 2 for the hook entries.
- TD-37 item 6, TD-35 item 1 and TD-02.
- The check is `doctor`'s own check of the install (TD-50 item 43), so the two never disagree.
- Claude Code's user and managed settings are outside the project and are not read. `doctor --unattended` says so (S-036).
- In human in the loop mode a person is watching, and the CLI checks Done whatever the hooks do, so a warning is enough there (TD-51 item 4).
- Built on 2026-12-11. The tests of `next` and `story done` are with the other loop tests in `test/e2e/loop.test.ts`, the stop gate's in `test/e2e/hooks.test.ts` and the router's in `test/unit/router.test.ts`, so the `tests` field names those three files. TD-52 items 6 to 10.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
