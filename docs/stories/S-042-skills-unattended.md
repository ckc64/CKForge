---
id: S-042
title: "The skills in an unattended run"
type: feature
feature: skills
after: [S-037]
priority: 2
tests: [test/e2e/handoff.test.ts, test/unit/content.test.ts, test/scenario/scenarios.test.ts]
status: Approved
---

## Story
As a developer I want `/chew`, `/stay` and `/unleash` to do their part without me in an unattended run, so that a run can plan from what is written down and can end cleanly when its context is full.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | In an armed unattended run, `doggo-stack handoff` ends the run at the context budget, so `next` says `stop`, the stop gate lets the session end, and the run's record says Budget | test |
| AC-2 | `/stay` in unattended mode saves the note, ends, and says the note is saved. A content test checks the procedure | test |
| AC-3 | `/chew` in unattended mode drafts stories from what is written down, takes the recommended answer to each open choice and lists it under "Assumptions" in the notes of each story it touches, and leaves every story in Draft. Smoke scenario D runs it (S-043) | test |
| AC-4 | A choice with no answer to recommend is not guessed: no story that depends on it is drafted, and the question is reported at the end. A content test checks the procedure | test |
| AC-5 | `/unleash unattended`, with no goal, takes the word as the mode, and the goal is what `next` names. A content test checks it | test |

## Notes
- Milestone M3b.
- TD-34 item 6, TD-50 items 13 and 21, and FR-506.
- Without AC-1 the stop gate would hold the stop that `/stay` ends with, since the run would still have an action left (TD-51 item 9).
- The modes tables of `/chew` and `/stay` were written in M3a. This story is where they are tested in a run.
- Built on 2026-12-12. TD-52 items 43 to 46. Smoke scenario D runs `/chew` in a real session with S-043.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
