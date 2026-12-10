---
id: S-014
title: "Approving and starting a story: the spec lock, `approve`, `start`, `block` and `unblock`"
type: feature
feature: ledger
after: [S-010, S-011, S-012]
priority: 1
tests: [test/e2e/story-approve.test.ts, test/e2e/story-start.test.ts]
status: Approved
---

## Story
As a developer I want to approve a story's criteria myself, in a terminal, and have that approval lapse when the criteria change so that the goal cannot be moved to fit the code.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `story approve` refuses without an interactive terminal and changes nothing | test |
| AC-2 | In a terminal it prints the criteria by kind with a count of each, and marks a story whose criteria are all `test` | test |
| AC-3 | It refuses while the gate settings are not approved, and names `gate approve` | test |
| AC-4 | When the person confirms, it writes `status: Approved` and the approval, with the spec hash, the gate settings hash and the date, into the story file | test |
| AC-5 | The spec hash covers the criteria, their kinds and the story type. Changing any of them, or the gate settings, makes the approval stale. Changing the title, the notes, `priority`, `feature` or `points` does not | test |
| AC-6 | `story start` refuses a story that is not Approved or whose approval is stale. Otherwise it records the start: the fingerprint, a hash of every file, and the phase | test |
| AC-7 | `story block` records a reason and what the person should do, and `story unblock` clears it. Nothing else is reset or deleted | test |

## Notes
- Milestone M2. Covers exit criteria 4 and 10. Serves exit criterion 1.
- TD-36 item 4, TD-38 item 3, and T4 and T9 in ARCHITECTURE.md. The terminal check is shared with `gate approve`, the baseline and sign off (TD-46).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
