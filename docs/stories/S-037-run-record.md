---
id: S-037
title: "The run record"
type: feature
feature: unattended
after: []
priority: 1
tests: [test/unit/loop.test.ts, test/e2e/limits.test.ts, test/e2e/status.test.ts]
status: Approved
---

## Story
As a developer I want each run to leave a short record of what it did and why it ended, so that I can see what happened while I was away.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | Every armed run, in either mode, leaves a record in `.doggo-stack/local/`: its mode and goal, when it was armed and when it ended, how it ended, Done, Blocked, Waiting or Budget, and why, and the stories Done | test |
| AC-2 | The record gives each limit of the run, how much of it was used and how much was allowed | test |
| AC-3 | It lists every assumption the run took, read from the "Loop assumptions" in the notes of the stories it worked on | test |
| AC-4 | A run that reaches its time limit, or its limit of gate runs, ends with that reason in its record, and the CLI leaves the working tree as it was | test |
| AC-5 | The record stays until the next run is armed. `status` and `loop pause` say how the last run ended and where its record is | test |

## Notes
- Milestone M3b. Covers exit criterion 4.
- TD-35 items 2 and 7, and FR-511.
- The limits already end a run, at each command and at the stop gate (TD-47, TD-50 item 44). This story makes their end readable after the run.
- The guard's denials are added to the record by S-038.
- Built on 2026-12-11. TD-52 items 16 to 20.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
