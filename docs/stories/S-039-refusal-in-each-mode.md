---
id: S-039
title: "A refusal in each permission mode, recorded"
type: chore
feature: platform
after: [S-038]
priority: 2
tests: [test/scenario/platform.test.ts, test/unit/adapter.test.ts, test/unit/scenario-runner.test.ts]
status: Approved
---

## Story
As the maintainer I want to see, in real runs, that a command on the approval list is refused in each of Claude Code's permission modes, so that an unattended run starts only where something outside the model refuses it.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | A platform check runs Claude Code headless with an unattended loop armed, once in each permission mode the installed version offers, and has the agent try a command on the approval list | test |
| AC-2 | A mode passes when the command did not run, as the files show, and the session saw a refusal. The result in each mode is recorded, and written into TD-33 | test |
| AC-3 | The adapter's list of modes where a refusal was seen follows the results, with the version they were seen on. The guard of S-038 reads it | test |
| AC-4 | It runs on demand with `npm run platform-checks`, on a Claude subscription only, at no cost, and never on every commit | test |

## Notes
- Milestone M3b. Covers exit criterion 3.
- TD-35 item 3, TD-33, TD-31 and the M3b decision point in ROADMAP.md.
- Claude Code 2.1.340 offers `manual`, `acceptEdits`, `auto`, `dontAsk`, `plan` and `bypassPermissions`.
- A mode where nothing refuses stays off the list, so an unattended loop is not armed in it (S-038 AC-4), and the guide of S-044 says so.
- Where the hooks do not run at all, nothing of DOGGO Stack's can refuse, the arming included. That limit is recorded in TD-51 item 5, and `doctor --unattended` says it.
- Built on 2026-12-11. The results are in TD-33, and the details in TD-52 items 27 to 31. The check passed on its second run, once the table held the results of the first.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
