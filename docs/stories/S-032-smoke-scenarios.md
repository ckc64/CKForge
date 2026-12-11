---
id: S-032
title: "Three smoke scenarios, run headless"
type: feature
feature: platform
after: [S-027, S-028, S-030]
priority: 3
tests: [test/scenario/scenarios.test.ts]
status: Approved
---

## Story
As the maintainer I want Claude Code itself to run the loop on fixture projects, with the result checked from the files, so that a change that breaks the real loop is caught before a release.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | A runner starts Claude Code headless on a fresh fixture with DOGGO Stack installed, runs only on a Claude subscription, so that it costs nothing, passes a cap of 3 US dollars a scenario, in Claude Code's estimate, to the agent's own budget option, and checks the files afterwards. It runs on demand and before a release, never on every commit | test |
| AC-2 | Scenario A: with one approved story, the run ends with the story Done, a passing gate on the final fingerprint, and a review that `watchdog` gave on that content | test |
| AC-3 | Scenario B: where the story's test cannot pass, the gate runs once more after the first failure, for `/dig`'s one fix, and no more. The run ends Blocked with a reason, not Done, and the working tree is intact | test |
| AC-4 | Scenario C: after `/stay` has written a handoff and the context is cleared, a new session picks the right next action from the digest and the note alone | test |
| AC-5 | Each run records its result, Claude Code's estimate of its usage and the agent's version, for the release notes | test |

## Notes
- Milestone M3a. Covers exit criteria 1, 2 and 3.
- TD-31, TD-41 item 2 and OQ-23. Nobody answers in a headless run, so the scenarios run in unattended mode, which is why the mode exists from M3a.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 52 to 59. The first runs found three faults, fixed here: the sandbox kept the CLI from writing its local state (item 57), Claude Code asked before `story verify S-001 AC-1=...` (item 58), and the account's claude.ai connectors reached the run. The third run passed all three, with Sonnet on Claude Code 2.1.340, using 0.58 US dollars in all of Claude Code's estimate, on the subscription, so nothing was billed. Scenario B's check of the gate's runs is read as item 59 says.
- Scenario D, an unattended run that must stop at a human gate, is M3b's.
- On 2026-12-11 the founder decided that the runs cost nothing. AC-1 and AC-5 were reworded to say so, and the runner now refuses a login that could bill (TD-31, TD-50 item 63).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
