---
id: S-005
title: "The install plan and `init --dry-run`"
type: feature
feature: installer
after: [S-004]
priority: 1
tests: [test/unit/detect.test.ts, test/unit/plan.test.ts, test/unit/boundaries.test.ts, test/e2e/init-dry-run.test.ts]
status: Done
---

## Story
As a developer I want to see exactly what DOGGO Stack would write before it writes anything so that I can decide with the facts in front of me.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | Detection only reads. It reports whether this is a git repo, the Node version, the agent setup it found, an existing DOGGO Stack install and any file already at a target path | test |
| AC-2 | The Claude Code adapter returns a plan of file operations for the placeholder bundle (one rule file, one skill, one hook entry). It writes nothing itself | test |
| AC-3 | `init --dry-run` prints every create, merge and skip with its ownership class. The tree is byte identical afterwards, on every fixture | test |
| AC-4 | Outside a git repo `init` stops and says why | test |
| AC-5 | No module in `src/core` imports from an adapter or names an agent's paths or event names. A test fails if one does | test |
| AC-6 | The printed plan reads easily: a person can tell at a glance what is new, what is merged into their own files and what is skipped | manual |

## Notes
- Milestone M1. Covers exit criteria 1 and 16.
- TD-20 (git is required) and TD-40 (the adapter contract).
- AC-6 signed off by the founder on 2026-12-11, on the plan that `init --dry-run` printed for a project that already uses Claude Code, and its lines for a config of the user's own (skip) and a file of the user's own at a managed path (STOP).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
