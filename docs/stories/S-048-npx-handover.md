---
id: S-048
title: "`npx doggo-stack` hands over to the project's runtime"
type: feature
feature: cli
after: [S-047]
priority: 2
tests: [test/e2e/handover.test.ts]
status: Draft
---

## Story
As a developer I want `npx doggo-stack <command>` to run the version my project installed, so that everyone on the project gets the same behaviour whatever npx has cached.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | In a project with DOGGO Stack set up, a command run from another copy runs the project's pinned runtime with the same arguments, input, output and exit status | test |
| AC-2 | `init`, `update`, `--help` and `--version` are not handed over, since each is about the copy that was started | test |
| AC-3 | The pinned runtime never hands over, so a command runs once | test |
| AC-4 | When the pinned runtime is missing, or does not match its record in the manifest, nothing is handed over: the command says so and points to `doctor` | test |

## Notes
- Milestone M4.
- TD-06 decided this on 2026-12-10, and drafting M4 found that it was never built. Today the copy that npx fetched runs against the project's files whatever its version.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
