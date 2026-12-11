---
id: S-041
title: "Commit isolation"
type: feature
feature: unattended
after: [S-040]
priority: 2
tests: [test/unit/guard.test.ts, test/unit/config.test.ts, test/e2e/loop.test.ts]
status: Approved
---

## Story
As a developer I want an unattended commit to hold exactly what the gate verified, and nothing that looks like a secret, so that what goes into history is what was checked.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | After an unattended commit, the CLI checks that the working tree is clean and that its content is the fingerprint the story's Done record names. If not, the run ends with the mismatch in its record, and starts no further story | test |
| AC-2 | The guard denies the commit when a file it would hold matches the secret patterns, and the story is blocked, naming the file | test |
| AC-3 | The patterns are a setting, `paths.secrets`, with defaults that cover `.env` files, private keys and credential files | test |
| AC-4 | A file that matches them and reached a commit anyway is found by the CLI's check afterwards: the run ends, the story is blocked naming the file, and the message says how a person can undo the commit. Nothing is pushed | test |

## Notes
- Milestone M3b. Covers the rest of exit criterion 5, and MVP_SCOPE success criteria 13 and 15.
- TD-35 item 6, TD-36 and FR-606.
- The clean tree that S-034 requires makes what changed since the run started the same as the run's own work.
- The CLI only reads git (TD-28), so it never rewrites a commit itself.
- Built on 2026-12-12. TD-52 items 38 to 42.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
