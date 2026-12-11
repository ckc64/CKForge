---
id: S-029
title: "The guard, and permission rules from the policy"
type: feature
feature: hooks
after: [S-021]
priority: 2
tests: [test/unit/guard.test.ts, test/e2e/hooks.test.ts, test/unit/config.test.ts]
status: Approved
---

## Story
As a developer I want risky commands to need my say, and DOGGO Stack's records out of the agent's reach, so that a careless agent cannot weaken the checks or do damage.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `.doggo-stack/config.json` gains a policy in three classes, never, approval and standing authorisation, with the defaults of ARCHITECTURE section 10. `init` renders it into Claude Code's own deny and ask rules, as merged entries in `.claude/settings.json` that `uninstall` removes | test |
| AC-2 | The rendered rules also allow DOGGO Stack's own runtime, so that the loop's commands do not prompt. The CLI still refuses approve, sign off and unblock without a terminal | test |
| AC-3 | The guard denies a direct edit to DOGGO Stack's evidence and local state, its manifest and its runtime, and to a story file's approval and record blocks and locked criteria, and names the command to use instead | test |
| AC-4 | The guard asks before a command on the approval list, and before an edit to either of the agent's settings files. It reads the command rather than matching its start, so `git -C . push` is caught as a push | test |
| AC-5 | When it has no objection it prints nothing and exits successfully. It never rewrites a tool's input, and it fails open on its own errors | test |
| AC-6 | It reads the run mode from the armed loop. In unattended mode it denies where it would ask, with the reason | test |
| AC-7 | It returns in 200 ms or less on the fixtures | test |

## Notes
- Milestone M3a. Covers exit criterion 4 and part of 6.
- TD-13, TD-15, TD-02, FR-601 to FR-605, and trust layers T7 and T9. The standing authorisation `commit` is in the policy and off. What it lets an unattended run do comes in M3b.
- Whether the guard refuses an agent's `loop pause`, or a second arming, was left for M3a. It is settled as an M3b matter in TD-49 item 7.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 34 to 43. The rules are named in the config's `policy`, and the agent's own rules are rendered from it. Whether a guard decision of ask, beside a native ask rule, prompts once is seen in S-033.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
