---
id: S-008
title: "`uninstall` and the round trip"
type: feature
feature: installer
after: [S-007]
priority: 1
tests: [test/e2e/uninstall.test.ts, test/e2e/round-trip.test.ts, test/e2e/uninstall-interrupt.test.ts]
status: Done
---

## Story
As a developer I want to remove DOGGO Stack and get my repo back as it was so that trying it costs me nothing.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `init` then `uninstall` restores every fixture. Created files are gone and merged files are byte identical | test |
| AC-2 | `uninstall` shows what it will remove and asks first | test |
| AC-3 | A managed file the user edited is kept and reported | test |
| AC-4 | A merged entry the user changed is left in place and reported. The others are removed | test |
| AC-5 | Seeded files and project data are kept. `--purge` removes them only after a second confirmation | test |
| AC-6 | A file DOGGO Stack created that now holds only DOGGO Stack's entry is removed. A file the user has added to is kept, without that entry | test |
| AC-7 | `init`, then changes to the project, then `uninstall`: every user change is intact | test |
| AC-8 | Interrupted after any single write, the next command returns the repo to the old state or the new state | test |

## Notes
- Milestone M1. Covers exit criteria 5, 6, 7 and 11.
- TD-39, item 4.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
