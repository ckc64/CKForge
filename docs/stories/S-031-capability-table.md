---
id: S-031
title: "The capability table, in `doctor`"
type: feature
feature: platform
after: [S-028, S-029, S-030]
priority: 3
tests: [test/unit/adapter.test.ts, test/e2e/doctor.test.ts]
status: Approved
---

## Story
As a developer I want to know which of the features DOGGO Stack uses my version of Claude Code has, so that I am told plainly when one will not work rather than finding out in the middle of a run.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | The Claude Code adapter fills its capability table: each capability DOGGO Stack uses, such as the three hook events, skills, subagents, rule files and permission rules, with the lowest version known to have it | test |
| AC-2 | `doctor` finds the installed Claude Code version and prints the table against it, marking what is missing. When it cannot find the version it says so | test |
| AC-3 | A missing capability is a warning in human in the loop mode, never an error, because hooks are only fast feedback. Refusing unattended mode comes in M3b | test |
| AC-4 | `doctor` says that DOGGO Stack's feedback may be absent in the bypass permission mode, until S-033 shows otherwise | test |

## Notes
- Milestone M3a. Covers exit criterion 9.
- TD-40 items 1 and 6, TD-30, TD-33 and FR-809.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 48 to 51. Every version in the table is from Claude Code's changelog.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
