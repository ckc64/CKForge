---
id: S-023
title: "`/chew`: an idea into stories"
type: feature
feature: skills
after: [S-021]
priority: 2
tests: [test/unit/content.test.ts, test/unit/router.test.ts, test/e2e/next.test.ts]
status: Done
---

## Story
As a developer I want an idea or a PRD turned into small stories with criteria that can be checked, so that the loop has well cut work to build.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `/chew` takes an idea or an existing PRD and drafts small stories, each with acceptance criteria that a test or a person can check, and the kind of each criterion. In human in the loop mode it asks when the idea leaves open a choice that changes what gets built, rather than assuming, and proposes `feature` and `after` where stories hang together | manual |
| AC-2 | It creates each story with `doggo-stack story new` and leaves it in Draft. It never approves one: it ends by giving the person the terminal command for each, `doggo-stack story approve <id>`. A content test checks this | test |
| AC-3 | Its description says the job plainly, since `/chew` is the hardest of the skills' names to guess. A content test checks that it names stories and criteria | test |
| AC-4 | `next` gives its Plan action a command that a person can run too, `doggo-stack story new "<title>"`, so that the step can be taken without the skill | test |

## Notes
- Milestone M3a.
- TD-48 items 3 and 5, FR-304 and FR-305.
- AC-4 comes from the founder's run of a story by hand on 2026-12-11: with no stories, `next` said to plan but gave no command.
- Its unattended behaviour, drafting from what is written down and listing the answers it chose as assumptions, is in its Modes table (TD-34 item 6). It is offered and tested in M3b.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 13 to 15. AC-1 is signed off with the other manual criteria at the end of M3a (TD-49 item 8).
- AC-1 signed off by the founder on 2026-12-11, on `/chew` turning an idea into two stories of the feature `ratings`, after asking five open choices with a recommended answer each ([M3A_SIGNOFF.md](../M3A_SIGNOFF.md)).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
