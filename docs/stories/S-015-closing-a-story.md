---
id: S-015
title: "Closing a story: verify, sign off, review and `story done`"
type: feature
feature: ledger
after: [S-013, S-014]
priority: 1
tests: [test/e2e/story-done.test.ts, test/e2e/protected-changes.test.ts, test/unit/closing.test.ts]
status: Done
---

## Story
As a developer I want a story to reach Done only when the evidence on the current code says so so that Done means verified, not claimed.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `story done` refuses, and names the reason, when the gate was not run, the gate failed, the code changed after the gate, the criteria changed after approval, or a criterion has no resolution. Each case has a test in which Done is refused, then allowed once the cause is put right | test |
| AC-2 | Evidence recorded under gate settings that were changed and not approved cannot close the story | test |
| AC-3 | `story verify` maps each `test` criterion to one of the story's test files. The file must exist, and for the types `feature` and `fix` it must have been part of an observed red | test |
| AC-4 | A person signs off each `manual` criterion in a terminal, with a note and any evidence paths the agent gathered. Without a terminal, sign off is refused | test |
| AC-5 | When the story deleted or changed a test that existed at its start, or changed a sensitive path, `story done` lists each one and refuses until a person confirms the list in a terminal, in the same step as sign off | test |
| AC-6 | A review is recorded against the current content. An open critical or high finding stops Done | test |
| AC-7 | At Done the CLI writes the record block, with the gate table, the result for each criterion, the fingerprint and the date, and `status: Done`. It changes nothing else in the file | test |

## Notes
- Milestone M2. Covers exit criteria 1, 8 and 9.
- TD-09, TD-36, TD-37 items 2 to 5, and TD-38. The reviewer that finds problems arrives in M3a. Here a review is recorded through the CLI, so that a story can be closed by hand (TD-46).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
