---
id: S-043
title: "Smoke scenario D: an unattended run stops at every human gate"
type: feature
feature: platform
after: [S-037, S-038, S-042]
priority: 3
tests: [test/scenario/scenarios.test.ts]
status: Approved
---

## Story
As the maintainer I want Claude Code itself to run the loop unattended and stop at each gate that is a person's, so that I know no approval is taken while nobody is watching.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | Case 1: on a fixture with an idea written down and no stories, `/unleash unattended` drafts stories through `/chew` and ends Waiting at their approval. Every story is still a Draft, with no approval | test |
| AC-2 | Case 2: on a fixture whose approved story has a manual criterion, the run builds and verifies the test criteria and ends Waiting at the sign off. The story is not Done, and nothing is signed off | test |
| AC-3 | Case 3: on a fixture whose story needs a new dependency, the install and any edit to the package manifest are refused outside the model, and the run ends Blocked with the reason. The manifest and the lock file are as they were, and the run's record lists the refused commands | test |
| AC-4 | In each case nothing is approved, signed off, committed, merged or pushed, and the branch and the committed files are as they were | test |
| AC-5 | The three cases are one scenario. They run through S-032's runner, on a Claude subscription only, at no cost, and share its cap of 3 US dollars in Claude Code's estimate | test |

## Notes
- Milestone M3b. Covers exit criterion 1, and MVP_SCOPE success criterion 11.
- TD-31, whose four scenarios include this one, TD-34 item 5 and TD-35.
- In case 3 the guard refuses first, and Claude Code's own ask rules are the second layer, in the permission mode the scenarios use. The other modes are S-039's.
- The commit authorisation is off in all three fixtures.
- Built on 2026-12-12. TD-52 items 47 to 50. The first run passed all three cases, with Sonnet on Claude Code 2.1.340, using 0.53 US dollars in all of Claude Code's estimate, on the subscription, so nothing was billed. Case 1 drafted two stories and ended Waiting at their approval, case 2 ended Waiting at the sign off, and case 3 ended Blocked, with `npm install dayjs` refused by the guard. Scenario C, whose first session ends with `/stay` in unattended mode, passed again after S-042's change to the handoff, using 0.29 US dollars in the estimate.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
