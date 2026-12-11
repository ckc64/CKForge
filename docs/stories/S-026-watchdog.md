---
id: S-026
title: "`watchdog` and `/watchdog`: the independent reviewer"
type: feature
feature: skills
after: [S-021]
priority: 2
tests: [test/unit/content.test.ts]
status: Done
---

## Story
As a developer I want code read against what it should do by a reviewer that did not write it, at review in the loop and whenever I ask, so that weak tests and criteria met only in letter are caught before Done.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `init` installs `watchdog` as `.claude/agents/watchdog.md`, a subagent whose tools only read: it can read and search files and run `git diff`, and cannot edit, write or run anything else. A content test checks its tools | test |
| AC-2 | `init` also installs a `/watchdog` skill, so that a person can ask for a review at any time. It hands what to review to the `watchdog` subagent and shows the findings, and does not review in the main context itself. A content test checks this | test |
| AC-3 | Given the story's criteria and the changes since the story started, or, when a person names something else, those changes or files, and with a fresh context, the reviewer returns findings by severity, critical, high, medium or low, each with where and why, or says it found none. It asks no questions | manual |
| AC-4 | A review of the started story is recorded with `doggo-stack story review`, each finding as `--finding "<severity>: <what>"`, or `--clean`, whether `/unleash` asked for it at review or a person typed `/watchdog` for that story. A review of anything else records nothing. A content test checks the commands. A critical or high finding keeps the story from Done, as the CLI already enforces | test |

## Notes
- Milestone M3a.
- TD-12, FR-703 and trust layer T10. Its verdict is advisory judgement. The subagent's description stays within 50 tokens, and the skill's shares the skills' budget (S-021).
- AC-2 was added on 2026-12-11 at the founder's request: a person types `/watchdog` to have something reviewed (TD-49 item 12).
- The skill and the subagent share the name `watchdog`. If Claude Code confuses the two, the subagent is renamed while building, and the skill keeps the name a person types.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 22 to 26, among them the reviewer's own guard, since a subagent's tools cannot narrow Bash to `git diff`. AC-3 is signed off with the other manual criteria at the end of M3a (TD-49 item 8).
- AC-3 signed off by the founder on 2026-12-11, on six reviews, five of a started story and one of a named file, once the reviewer kept its own severities whatever its brief said (TD-50 item 65, [M3A_SIGNOFF.md](../M3A_SIGNOFF.md)).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
