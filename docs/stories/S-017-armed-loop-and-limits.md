---
id: S-017
title: "The armed loop: run mode, limits, and `uninstall` refused while it runs"
type: feature
feature: router
after: [S-016]
priority: 1
tests: [test/e2e/loop.test.ts, test/e2e/limits.test.ts]
status: Done
---

## Story
As a developer I want a running loop to stay inside limits that the CLI counts itself so that a run that wanders stops without anyone watching it.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `story start --loop` arms a loop and records its mode, `hitl` by default or `unattended`, and its goal, one story or one feature. `loop pause` disarms it. A second loop in the same working tree is refused, naming the first | test |
| AC-2 | Fix attempts are counted for each failed gate. Past `loop.maxFixAttempts` the story is Blocked. The same failure twice with no recorded progress between blocks it whatever the setting | test |
| AC-3 | Reaching the time limit ends the run. Reaching the gate run limit blocks the story, and so does reaching the changed file limit, for a person to look. Each is tested with a fake clock or counter | test |
| AC-4 | The limits are checked on every CLI call. Once one is reached, `next` returns stop with the reason | test |
| AC-5 | The run ends after `loop.maxStoriesPerRun` stories are Done | test |
| AC-6 | `uninstall` refuses while a loop is armed, and says how to disarm it | test |

## Notes
- Milestone M2. Covers exit criteria 11 and 12.
- TD-26 item 3, TD-34 item 2 and TD-35 item 2. The preconditions of an unattended run, `doctor --unattended` and the run record come in M3b.
- What was settled while building it is in TD-47 items 79 to 88. The counts belong to the run, kept in `.doggo-stack/local/loop.json`, and not to the checkpoint as item 32 first planned (item 80). `next` gained a twentieth action, `stop`.
- The unit cases of the record and the limits are in `test/unit/loop.test.ts`, and the router's rows for the loop in `test/unit/router.test.ts`.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
