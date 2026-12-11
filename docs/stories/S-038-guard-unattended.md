---
id: S-038
title: "The guard in an unattended run"
type: feature
feature: unattended
after: [S-034, S-037]
priority: 1
tests: [test/unit/guard.test.ts, test/e2e/hooks.test.ts, test/unit/adapter.test.ts]
status: Approved
---

## Story
As a developer I want the guard to hold an unattended run to the run it was started as, so that the agent cannot reset its limits, push its work, or start where nothing would refuse a risky command.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | In an unattended run the guard denies the agent's `doggo-stack loop pause` unless `next` says `stop` or `finished`, and says why | test |
| AC-2 | It denies a second arming from the session that armed the run, so that a run's limits cannot be reset from inside it | test |
| AC-3 | It denies every `git push` in an unattended run, whatever the branch | test |
| AC-4 | It denies arming an unattended loop in a permission mode that is not on the adapter's list of modes where a refusal was seen, and names the modes that are. It reads the mode from Claude Code's hook input, and the capability table gains that field, which unattended mode needs | test |
| AC-5 | While a loop is armed, each denial it makes is added to the run's record, with the command and the reason. A write that fails never changes its decision | test |
| AC-6 | It still returns in 200 ms or less on the fixtures | test |

## Notes
- Milestone M3b. Covers part of exit criterion 3.
- TD-49 item 7, TD-34 item 5, TD-35 item 3, TD-15 and TD-02.
- The list of modes starts with the two in which S-033 saw the guard refuse, `acceptEdits` and `bypassPermissions`, on Claude Code 2.1.340. S-039 checks the others.
- The guard notes the session that armed the run, from the hook input, to tell a second arming from the first (TD-51 item 6). This and AC-5 are the only things it writes.
- Built on 2026-12-11. TD-52 items 21 to 26.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
