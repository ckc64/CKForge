---
id: S-013
title: "`gate`, `gate --red` and the baseline"
type: feature
feature: gates
after: [S-010, S-012]
priority: 1
tests: [test/unit/gate-summary.test.ts, test/e2e/gate.test.ts, test/e2e/gate-red.test.ts]
status: Approved
---

## Story
As a developer I want DOGGO Stack to run my project's checks itself and keep what it saw so that "the tests pass" is something observed, not something said.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `gate` runs the configured checks in order and stops at the first failure. For each it records the command, exit code, duration, log file and fingerprint | test |
| AC-2 | A check that runs past its time limit is stopped and recorded as failed. A failing check is not retried | test |
| AC-3 | What `gate` prints is a summary with counts and the first failing lines, inside its budget of 300 tokens on a fixture with 500 failing lines. The full log is on disk, and the summary names it | test |
| AC-4 | With no check configured, `gate` reports "not run" and records nothing that can count as a pass | test |
| AC-5 | `gate --red` runs the story's test files through the project's test command and records the failure it expects, or that red was not seen. While a story is started, `gate` runs the same files first and records whether they passed | test |
| AC-6 | A person records the baseline in a terminal: the checks that fail before any story starts. A check in the baseline may still fail without stopping Done, and the output says so. A check that passed when the baseline was taken must pass. Without a terminal, recording a baseline is refused | test |

## Notes
- Milestone M2. Covers exit criterion 3 and the first half of exit criterion 14. Serves exit criteria 1 and 5.
- TD-14, TD-21 and TD-27. v0.1 trusts exit codes and parses no test reports. So inside a check that already fails, a new failure cannot be told from an old one, and the output says so (TD-46).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
