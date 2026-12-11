---
id: S-022
title: "`/doghouse`, and the memory files"
type: feature
feature: skills
after: [S-021]
priority: 2
tests: [test/unit/content.test.ts, test/e2e/init.test.ts]
status: Done
---

## Story
As a developer I want one command in Claude Code that checks and looks after the install, and the project's memory set up for me, so that I do not have to learn the CLI to set DOGGO Stack up.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `init` seeds `PROJECT.md`, `DECISIONS.md` and `LEARNINGS.md` in the workspace's memory folder, each a short template inside its size budget. They are seeded files, so DOGGO Stack never changes them again | test |
| AC-2 | `init` ends by pointing to `/doghouse` to finish setting up and `/unleash` to start work | test |
| AC-3 | `/doghouse` replaces the placeholder skill. In Claude Code it checks the install with `doctor`, says what is installed and what to do about each problem, drafts `PROJECT.md` from the project, and proposes gates where `init` found none. Asked to take DOGGO Stack out, it shows what `uninstall` would remove and runs it only once the person agrees | manual |
| AC-4 | It shows a change before making it. It leaves approving gates to the person at a terminal, giving the command to run, and it never runs `uninstall --purge`. Asked to update, it says that `update` comes in M4. A content test checks all three | test |

## Notes
- Milestone M3a.
- TD-48 item 3, TD-24, FR-205 and ARCHITECTURE section 8. `PROJECT.md` stays within 100 lines (MVP_SCOPE.md).
- A skill cannot install what installs it, so the first install still starts in a terminal with `init` (TD-48).
- Built on 2026-12-11. What was settled while building it is in TD-50 items 7 to 12, among them `uninstall --dry-run`, which `/doghouse` uses to show what would go. AC-3 is signed off with the other manual criteria at the end of M3a (TD-49 item 8).
- AC-3 signed off by the founder on 2026-12-11, on `/doghouse` run on a fresh project: the install check, a drafted `PROJECT.md`, a proposed gate, and taking DOGGO Stack out only once the person agreed ([M3A_SIGNOFF.md](../M3A_SIGNOFF.md)).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
