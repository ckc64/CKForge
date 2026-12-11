---
id: S-009
title: "`doctor`: report and repair"
type: feature
feature: installer
after: [S-008]
priority: 1
tests: [test/e2e/doctor.test.ts, test/e2e/manifest-loss.test.ts]
status: Done
---

## Story
As a developer I want one command that tells me whether my DOGGO Stack install is healthy and can mend its own record so that I am never left with a half known state.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `doctor` reports a modified managed file, a missing file, a runtime hash mismatch, a Node version below 22 and a missing git repo | test |
| AC-2 | `doctor` changes nothing unless `--repair` is given | test |
| AC-3 | With the manifest deleted, `doctor --repair` rebuilds it from the runtime's index of shipped files and from the entries that identify themselves | test |
| AC-4 | After that repair, `uninstall` removes exactly what `init` created | test |
| AC-5 | A file at a DOGGO Stack path whose content is not ours is treated as the user's. `--repair` and `uninstall` both keep it and report it | test |
| AC-6 | `uninstall` with no manifest and no repair follows the same rule | test |
| AC-7 | `init`, then changes to the project, then `doctor`, then `uninstall`: every user change is intact | test |
| AC-8 | Each finding says what to do next, in one line | manual |

## Notes
- Milestone M1. Covers exit criteria 8, 10 and 12.
- TD-39, item 5.
- AC-8 signed off by the founder on 2026-12-11, on what `doctor` reported for an install with its rules file edited, its hook removed from .claude/settings.json and its runtime deleted.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
