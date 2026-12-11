---
id: S-018
title: "`status`, progress per feature, and the session digest"
type: feature
feature: router
after: [S-016]
priority: 1
tests: [test/e2e/status.test.ts]
status: Done
---

## Story
As a developer I want one board that shows every story, what blocks it and what needs me, with progress per feature, so that I can see where the project stands at a glance.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `status` lists every story with its phase, any blocker and what needs the developer | test |
| AC-2 | It shows progress for each feature and for the project: Done stories over all stories, weighted by `points` only when every story in scope has them. It says which of the two it shows | test |
| AC-3 | Progress is worked out from the story files each time and stored nowhere | test |
| AC-4 | `status --brief` gives the active story, its phase, the last gate result, the next action and any blocker, in 300 tokens or less | test |
| AC-5 | The board reads easily: a person can tell at a glance what needs them | manual |
| AC-6 | `status --json` gives the board and the progress as JSON with a `schema` number, and a test pins the fields that number promises, as for `next` | test |

## Notes
- Milestone M2. Covers the second half of exit criterion 13.
- TD-14 and TD-43 item 6. The hook that gives the digest to the agent at session start comes in M3a.
- AC-6 was added on 2026-12-10 with the rename. It is the format a future dashboard reads (TD-48 item 7).
- Built on 2026-12-11. What was settled while building it is in TD-47 items 89 to 94, and item 79 was revised: the loop's record is on no story between stories, so the board does not name a story that is Done as the one the run is on.
- AC-5 signed off by the founder on 2026-12-11, on `status` and `status --brief` for a sample project with a story started, one in Draft, one blocked and one Done.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
