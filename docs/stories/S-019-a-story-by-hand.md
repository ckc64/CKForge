---
id: S-019
title: "A story driven by hand from Draft to Done"
type: chore
feature: ledger
after: [S-017, S-018]
priority: 1
tests: [test/e2e/story-by-hand.test.ts]
status: Done
---

## Story
As a developer I want to take a story through every phase with the CLI alone so that the workflow works, and can be checked, before any agent is involved.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | On a fixture project, a `feature` story goes from Draft through approve, start, an observed red, a passing gate, verify, sign off and review to Done with CLI commands only, and `next` names each step before it is taken | test |
| AC-2 | A `refactor` story reaches Done without an observed red. A `feature` story cannot | test |
| AC-3 | A story blocked part way is unblocked and finishes, with nothing reset | test |
| AC-4 | The finished story file holds the record block, and committing the work does not make its evidence stale | test |

## Notes
- Milestone M2. Covers exit criterion 5.
- Release criteria 3 and 13 in MVP_SCOPE.md. This path is also how a person finishes a story when no agent is available.
- Built on 2026-12-11, as tests only: every command it takes was there already. AC-1 lists the review after the sign off, but `next` names the review first, so that a person signs off the code as it ends (TD-47 item 71), and the test follows `next`. A feature without red is refused at `story verify` already, before `story done`. Red's evidence is bound to the code before it was written, so after Done only its fingerprint differs, which `done` allows for red.
- AC-5 moved to M3a on 2026-12-11, at the founder's request. It asked a person to take a story from Draft to Done following only what the CLI prints. The founder will use DOGGO Stack through its skills, not by typing CLI commands, so the check is made with `/unleash` instead, as S-027 AC-6. M2's exit criterion 5 stays covered by AC-1's test. With AC-1 to AC-4 passing, S-019 is Done.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
