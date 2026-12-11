---
id: S-026
title: "`watchdog`: the independent reviewer"
type: feature
feature: skills
after: [S-021]
priority: 2
tests: [test/unit/content.test.ts]
status: Draft
---

## Story
As a developer I want each story's code read against its criteria by a reviewer that did not write it, so that weak tests and criteria met only in letter are caught before Done.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `init` installs `watchdog` as `.claude/agents/watchdog.md`, a subagent whose tools only read: it can read and search files and run `git diff`, and cannot edit, write or run anything else. A content test checks its tools | test |
| AC-2 | Given the story's criteria and the changes since the story started, not the whole spec, and with a fresh context, it returns findings by severity, critical, high, medium or low, each with where and why, or says it found none. It asks no questions | manual |
| AC-3 | `/unleash` records its result with `doggo-stack story review`, each finding as `--finding "<severity>: <what>"`, or `--clean`. A content test checks the commands. A critical or high finding keeps the story from Done, as the CLI already enforces | test |

## Notes
- Milestone M3a.
- TD-12, FR-703 and trust layer T10. Its verdict is advisory judgement, and its description stays within 50 tokens (S-021).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
