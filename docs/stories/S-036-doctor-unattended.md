---
id: S-036
title: "`doctor --unattended`"
type: feature
feature: unattended
after: [S-034, S-035]
priority: 2
tests: [test/e2e/doctor.test.ts]
status: Approved
---

## Story
As a developer I want one command that tells me whether an unattended run can start here, and what would still stop it, so that I put things right before I leave it running.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `doggo-stack doctor --unattended` reports each precondition of S-034 and S-035 as it stands now, with what to do about each one that fails, and exits with failure when one does | test |
| AC-2 | It reports what Claude Code would still stop to ask about in an unattended run, from the project's settings: whether the sandbox is on, and whether DOGGO Stack's own runtime is allowed | test |
| AC-3 | It says what it cannot see: Claude Code's user and managed settings, and the permission mode a session will use. It recommends the sandbox, and a turn or time cap of the platform's own for a headless run, and never the bypass permission mode | test |
| AC-4 | Like `doctor`, it changes nothing. Without `--unattended`, `doctor` is as it was | test |

## Notes
- Milestone M3b.
- TD-34 item 8, TD-35 item 1, TD-30 and FR-509.
- S-040 adds a line for the commit authorisation and the branch.
- The permission modes in which a refusal was seen come from S-039, and `doctor --unattended` lists them.
- Built on 2026-12-11. TD-52 items 11 to 15.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
