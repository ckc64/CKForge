---
id: S-024
title: "`/dig`: the cause first, one fix, then block"
type: feature
feature: skills
after: [S-021]
priority: 2
tests: [test/unit/content.test.ts]
status: Approved
---

## Story
As a developer I want a failed gate handled by finding its cause before any code changes, with one attempt and then a clear blocker, so that the agent does not thrash or weaken a test to reach green.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `/dig` reads the gate's summary and its full log on disk, states the cause it found and the evidence for it, then makes one fix and runs `doggo-stack gate` again. A content test checks the steps, and smoke scenario B runs them (S-032) | test |
| AC-2 | If the gate still fails, or no cause can be shown, it blocks the story with `doggo-stack story block`, giving a reason and what a person should do, and stops. A content test checks that it names the command with both | test |
| AC-3 | It takes the number of attempts from the project, through `next`, rather than from its own text, so the skill and the CLI's fix attempt limit cannot disagree. A content test checks that it states no number of its own | test |

## Notes
- Milestone M3a.
- TD-48 item 3, FR-503 and ARCHITECTURE section 6. The same failure twice in a row already blocks a story in an armed loop (S-017).
- Never deleting, skipping or loosening a test is a rule of the constitution (S-021), and is not written again here.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 16 to 18. For AC-3, `next`'s fix action now says how many fix attempts the run allows. Smoke scenario B runs the steps in S-032.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
