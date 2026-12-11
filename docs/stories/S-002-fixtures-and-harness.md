---
id: S-002
title: "Fixture repos and the test harness"
type: chore
feature: installer
after: [S-001]
priority: 1
tests: [test/e2e/fixtures.test.ts]
status: Done
---

## Story
As the maintainer I want every kind of repo DOGGO Stack will meet as a fixture I can build in a temporary folder so that each installer story is tested against all of them.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | One helper builds each fixture into a temporary git repo: empty, Node with existing agent settings and a `CLAUDE.md`, non Node, a mobile app with generated folders and nested platform projects, a dirty working tree, files already at DOGGO Stack's target paths, and a repo with its own `.gitignore` | test |
| AC-2 | A change helper applies a named set of edits to any fixture (edit, delete or add a file), so later stories can build the "already installed" and "edited by the user" states | test |
| AC-3 | A snapshot helper records a tree byte for byte, with file modes, and reports the first difference between two snapshots | test |
| AC-4 | A fault helper stops a run after the Nth file write, for any N | test |
| AC-5 | Every fixture is synthetic. None holds code or names from a real project | manual |

## Notes
- Milestone M1. Serves exit criteria 2, 5, 7 and 12.
- The fixture list is in TD-41.
- AC-5 signed off by the founder on 2026-12-11, on a summary of the seven fixtures in test/helpers/fixtures.ts, and a search of test/, src/ and content/ that found no name of a real project.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
