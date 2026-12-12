---
id: S-051
title: "State written by an older version"
type: feature
feature: update
after: [S-049]
priority: 2
tests: [test/e2e/update-state.test.ts]
status: Draft
---

## Story
As a developer I want DOGGO Stack's own records carried over when it is updated, so that approvals and work under way are neither lost nor misread.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `update` brings the manifest and the approved gates to the new version's schema, shows that in its plan, and first copies each file as it was into `.doggo-stack/local/backup/`, which it names | test |
| AC-2 | A migration that fails leaves every file as it was and says which one could not be read | test |
| AC-3 | Evidence, checkpoints and run records of an older schema are never read as a pass. Each is read as out of date, with the command that makes it again | test |
| AC-4 | After a teammate pulls an updated install, their first command works: the local state their older version wrote is handled as in AC-3 | test |
| AC-5 | The runtime goes on reading a config of an older schema. `update` never rewrites the config, and says when a setting it holds has changed its meaning | test |

## Notes
- Milestone M4. Covers the state migration of exit criterion 3, and FR-106.
- Every schema is at 1 today, so no real migration is due. The tests give the machinery a schema 2 and a step to it, and the first real change uses it.
- The config is seeded and so the project's. That is why it is read and not migrated.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
