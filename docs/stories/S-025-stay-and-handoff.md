---
id: S-025
title: "`/stay`: the handoff, and the context budget"
type: feature
feature: skills
after: [S-021]
priority: 2
tests: [test/unit/content.test.ts, test/e2e/handoff.test.ts]
status: Done
---

## Story
As a developer I want the agent to leave a short note before its context is cleared, holding only what the files do not already say, so that a fresh session carries on without me explaining the work again.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `/stay` saves the note with a new command, `doggo-stack handoff`, which keeps it in `.doggo-stack/local/HANDOFF.md`: the step in progress, what was learned and the first thing to do, pointing to files rather than copying them | test |
| AC-2 | `handoff` refuses a note over its size limit, and a second note replaces the first | test |
| AC-3 | In use, `/unleash` hands over to `/stay` after a whole story, after a compaction, and at a soft limit of about 100,000 tokens, asking first in human in the loop mode whether to clear and resume or to keep going. `/stay` adds lessons that will last to `LEARNINGS.md` and keeps it within its budget | manual |

## Notes
- Milestone M3a. With S-028, makes smoke scenario C possible.
- FR-207, FR-505, TD-34 item 4 and ARCHITECTURE section 8.
- The note is written through the CLI because it lives in the local state that the guard protects (S-029), and so its size has a limit. `handoff` is a ninth command, inside the budget of about ten.
- Reading the note once and deleting it is the digest's job (S-028). In unattended mode `/stay` writes the note and stops the run, which comes in M3b.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 19 to 21. AC-3 is signed off with the other manual criteria at the end of M3a (TD-49 item 8).
- AC-3 signed off by the founder on 2026-12-11, on the hand-over to `/stay` after a story, after the last story of a run and after a compaction, once the fixes of TD-50 items 66 to 68 were in. The 100,000 token limit was not tried ([M3A_SIGNOFF.md](../M3A_SIGNOFF.md)).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
