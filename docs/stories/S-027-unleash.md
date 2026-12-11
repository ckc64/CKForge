---
id: S-027
title: "`/unleash`: the loop, with a person in it"
type: feature
feature: skills
after: [S-022, S-023, S-024, S-025, S-026]
priority: 1
tests: [test/unit/content.test.ts]
status: Done
---

## Story
As a developer I want one command in Claude Code that takes a story or a feature through the whole workflow, asking me at each step, so that I can build with the agent without driving the CLI myself.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `/unleash` with a story, or with `--feature` and a name, arms a loop with `doggo-stack story start --loop`, then repeats: ask `doggo-stack next --json`, take the one action it names, let the CLI record the result, and ask again. It ends at Done, Blocked, Waiting or Budget and says which. A content test checks the procedure, and smoke scenario A runs it (S-032) | test |
| AC-2 | Where a person must act, to approve, sign off, unblock or approve the gates, it gives the terminal command and waits. It never runs those commands itself. A content test checks that they appear only as commands for the person | test |
| AC-3 | It hands over to `/chew` when there are no stories, to `/dig` after a failed gate, to `watchdog` at review and to `/stay` at the context budget. A content test checks each hand over | test |
| AC-4 | For the story types that need it, the story's tests are written and seen failing with `doggo-stack gate --red` before the code. A content test checks the step | test |
| AC-5 | The mode is a parameter from here on, `hitl` by default. Unattended mode is not offered to users until M3b: no description or help mentions it, and only the smoke scenarios use it. A content test checks this | test |
| AC-6 | A person takes a story from Draft to Done on a fresh project with `/unleash`, following only what it says. In human in the loop mode it shows each next step and why and asks before each phase, and asked only where things stand, it explains what `next` and `status` say and changes nothing | manual |

## Notes
- Milestone M3a.
- TD-48 item 3, TD-34, TD-41 item 2, FR-501, FR-502, FR-512 and ARCHITECTURE section 6.
- AC-6 was moved here from S-019 AC-5 on 2026-12-11, at the founder's request: the founder will use DOGGO Stack through its skills, not by typing CLI commands.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 27 to 30. For AC-5 the CLI's help now shows `--mode <mode>` without its values. AC-6 is signed off with the other manual criteria at the end of M3a (TD-49 item 8).
- AC-6 signed off by the founder on 2026-12-11, on two stories taken from Draft to Done on a fresh project by following `/unleash`, and on "where do things stand?" changing nothing. In one new session it wrote the failing tests before asking ([M3A_SIGNOFF.md](../M3A_SIGNOFF.md)).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
