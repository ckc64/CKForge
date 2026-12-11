---
id: S-001
title: "Project scaffold and CI"
type: chore
feature: installer
after: []
priority: 1
tests: [test/unit/package.test.ts, test/e2e/build.test.ts]
status: Done
---

## Story
As the maintainer I want a repo that builds, tests and packs from the first commit so that every later story starts from a failing test and a working pipeline.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `npm test` runs TypeScript tests with Node's built in test runner and passes | test |
| AC-2 | The build produces one unminified file, `dist/doggo-stack.mjs`, and `node dist/doggo-stack.mjs --version` prints the package version | test |
| AC-3 | The packed tarball holds only `dist` and `content`, declares no `dependencies` and has no install scripts | test |
| AC-4 | `package.json` is marked private, so an accidental publish fails | test |
| AC-5 | CI runs lint, tests and the build on macOS and Linux with Node 22 and 24. A Windows job reports without failing the build | manual |

## Notes
- Milestone M1. Covers exit criterion 9.
- Type `chore`, so observed red is not required (TD-27).
- The one lint and format tool is chosen here (TD-42).
- Nothing is published. The package stays private until a release is approved.
- AC-5 signed off by the founder on 2026-12-11, on the CI workflow and its run on main at 780235f: the four required jobs passed, and the Windows job failed without failing the run.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
