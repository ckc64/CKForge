---
id: S-030
title: "The stop gate"
type: feature
feature: hooks
after: []
priority: 2
tests: [test/e2e/hooks.test.ts]
status: Approved
---

## Story
As a developer I want an armed loop to keep the agent working while there is work it can do, and to let it stop when there is not, so that a run does not end half way and never traps me.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `init` registers a stop hook. It is silent unless a loop is armed | test |
| AC-2 | While one is armed, it asks the router. If an action the agent can take remains, it blocks the stop and gives that action and its command as the reason, in 100 tokens or less | test |
| AC-3 | `stop`, `finished`, Waiting and any action that is a person's let the session end | test |
| AC-4 | It checks the loop's limits as the commands do, so a run past a limit ends rather than goes on | test |
| AC-5 | It never traps anyone: it fails open, and `doggo-stack loop pause` disarms it. The platform's own limit on continuations stays in force | test |
| AC-6 | It returns in 200 ms or less on the fixtures | test |

## Notes
- Milestone M3a. Covers part of exit criterion 6.
- TD-13, TD-26, FR-504 and ARCHITECTURE section 6. The armed loop and its limits are S-017's.
- Whether to keep it, or to pair the loop with the native `/goal` instead, is decided at the end of M3a from S-033's run (cut line 1 in MVP_SCOPE.md).
- Built on 2026-12-11. What was settled while building it is in TD-50 items 44 to 47. In human in the loop mode a stop that asks the person something ends, so that `/unleash` can ask before each phase.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
