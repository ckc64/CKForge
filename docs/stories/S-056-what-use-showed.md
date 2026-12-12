---
id: S-056
title: "What use showed"
type: chore
feature: dogfood
after: [S-054, S-055]
priority: 3
tests: [test/unit/friction.test.ts]
status: Draft
---

## Story
As the maintainer I want everything that went wrong in real use settled before the release, so that v0.1 ships with its known faults fixed or said out loud.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | Every entry in `docs/FRICTION.md` has an outcome: fixed, with the story or pull request; deferred, with a reason and a release; or an open question, with its id | test |
| AC-2 | At least three of M4's stories carry a record block that the CLI wrote at Done | test |
| AC-3 | `docs/FRICTION.md` lists the real unattended runs of M4 with the minutes, gate runs, fix attempts and changed files each one used | test |
| AC-4 | The default limits of a run are kept or changed on those numbers, and the decision is recorded with them | manual |

## Notes
- Milestone M4. Covers exit criteria 1, 4 and 5 (TD-35).
- A run's record is kept only until the next run is armed (S-037), so each run's numbers are copied into the list as it ends.
- It is the last story of M4.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
