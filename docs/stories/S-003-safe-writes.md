---
id: S-003
title: "Safe writes: atomic files, a journal, recover first, one writer"
type: feature
feature: installer
after: [S-002]
priority: 1
tests: [test/unit/fsx.test.ts]
status: Done
---

## Story
As a developer running DOGGO Stack in my repo I want an interrupted command to leave my files as they were or fully changed so that a crash never costs me work.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | A file is written to a temporary name and renamed into place. A partial file is never visible at the target path | test |
| AC-2 | An operation with several writes records a journal before its first change and removes it after its last | test |
| AC-3 | With an unfinished journal on disk, recovery returns the tree to the state before the operation or completes it, and says which | test |
| AC-4 | Interrupted after any single write, an operation with several writes always recovers to the old state or the new state | test |
| AC-5 | A second operation started while the lock is held is refused, with a message that names the holder. A lock left by a dead process is detected and cleared | test |

## Notes
- Milestone M1. The mechanism behind exit criteria 7 and 14.
- TD-39, items 1, 2 and 7. Lives in `src/core/fsx.ts`.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
