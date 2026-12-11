---
id: S-034
title: "The preconditions of an unattended run"
type: feature
feature: unattended
after: []
priority: 1
tests: [test/e2e/loop.test.ts]
status: Approved
---

## Story
As a developer I want an unattended run to start only from a known state, so that everything it changes is its own work and nothing it relies on is missing.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `doggo-stack story start <id> --loop --mode unattended` arms nothing on a working tree with changes that are not committed, and names them. Files that git ignores do not count | test |
| AC-2 | It arms nothing while another loop is armed in this working tree, and names that loop | test |
| AC-3 | It arms nothing when the installed Claude Code lacks a capability that unattended mode needs, or does not say its version. It names each capability that is missing, and the version that has it | test |
| AC-4 | It arms nothing when the story's approval no longer matches its criteria or the approved gates, and says to approve it again | test |
| AC-5 | Each refusal prints the reason and what to do, and changes nothing on disk. With every precondition met, the loop is armed as before | test |
| AC-6 | A loop armed in human in the loop mode is armed as before: these checks are for unattended runs | test |

## Notes
- Milestone M3b. Covers exit criterion 2, with S-035 for DOGGO Stack's hook entries.
- TD-35 item 1, TD-40, FR-509 and ARCHITECTURE section 6.
- One loop per working tree already holds in both modes (S-017). AC-2 tests it again for an unattended run.
- Unattended mode needs every capability in Claude Code's table (TD-51 item 3). The version is asked only here and in `doctor`, so other commands pay nothing for it.
- The commit authorisation's check of the branch is S-040's.
- Built on 2026-12-11. What was settled while building it is in TD-52 items 1 to 5. The checks are in `src/cli/unattended.ts`, for `doctor --unattended` to report the same.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
