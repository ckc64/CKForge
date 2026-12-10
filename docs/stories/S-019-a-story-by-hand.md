---
id: S-019
title: "A story driven by hand from Draft to Done"
type: chore
feature: ledger
after: [S-017, S-018]
priority: 1
tests: [test/e2e/story-by-hand.test.ts]
status: Approved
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
| AC-5 | A person takes a story from Draft to Done on a fresh project, following only what the CLI prints | manual |

## Notes
- Milestone M2. Covers exit criterion 5.
- Release criteria 3 and 13 in MVP_SCOPE.md. This path is also how a person finishes a story when no agent is available.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
