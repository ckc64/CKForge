---
id: S-033
title: "The scheduled checks of the platform"
type: chore
feature: platform
after: [S-029, S-030, S-032]
priority: 3
tests: [test/scenario/platform.test.ts]
status: Approved
---

## Story
As the maintainer I want the questions that Claude Code's documentation leaves open answered by real runs, so that the design rests on what the platform does rather than on what we assume.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | A scenario run in the bypass permission mode shows whether the guard still denies a protected edit. The result is written into TD-33, and what `doctor` says follows it | test |
| AC-2 | A scenario run with a second hook that rewrites the tool's input on the same call shows whether the guard still decides on what will run | test |
| AC-3 | The same small story is run once with DOGGO Stack's stop gate and once with the native `/goal` and the stop gate off, and both results are recorded | test |

## Notes
- Milestone M3a. Covers exit criterion 7.
- TD-33 and TD-26, ARCHITECTURE section 6, and cut line 1 in MVP_SCOPE.md. The runs use S-032's runner and its spend cap, in disposable fixtures.
- Whether to keep the stop gate or pair the loop with `/goal` is a technical decision, made from AC-3's result and recorded in the decisions.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
