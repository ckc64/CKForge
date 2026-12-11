---
id: S-040
title: "The commit authorisation"
type: feature
feature: unattended
after: [S-036, S-038]
priority: 2
tests: [test/unit/router.test.ts, test/unit/guard.test.ts, test/unit/config.test.ts, test/e2e/loop.test.ts, test/e2e/doctor.test.ts]
status: Approved
---

## Story
As a developer I want an unattended run to commit its finished story on my story branch when I allow it, and never on the default branch unless I say so, so that the run's work is saved without touching the branch others share.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | With `policy.standing.commit` on, arming an unattended loop on the default branch arms nothing, unless a second setting, `policy.standing.commitOnDefaultBranch`, is on too. Both are off by default | test |
| AC-2 | With the commit authorisation on, once a story is Done in an unattended run, `next` gives a `commit` action, the agent's, with the git command that commits the story's work, and the guard lets that commit through | test |
| AC-3 | In an unattended run the guard denies any other commit: before Done, with the authorisation off, or on a branch the settings do not allow | test |
| AC-4 | With the authorisation off, an unattended run ends after each story is Done, and says that a commit is needed | test |
| AC-5 | `doctor --unattended` says whether the authorisation is on, and whether a commit would be allowed on the current branch | test |

## Notes
- Milestone M3b. Covers part of exit criterion 5.
- TD-34 item 7, TD-28, TD-35 item 1 and FR-606.
- The agent commits, and the CLI checks the commit afterwards (TD-28, TD-35 item 6). Its check is S-041.
- Nothing is pushed (S-038 AC-3). Human in the loop mode is as it was: the agent asks before committing.
- Built on 2026-12-12. TD-52 items 32 to 37.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
