---
id: S-016
title: "The router: `next`"
type: feature
feature: router
after: [S-015]
priority: 1
tests: [test/unit/router.test.ts, test/e2e/next.test.ts]
status: Approved
---

## Story
As a developer or an agent I want one command that says what to do next, worked out from the files alone, so that nobody has to remember where the work stands.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `next` returns one action and the reason for it, as text or as JSON. The same files always give the same answer | test |
| AC-2 | A table of cases ported from the reference loop's router tests passes. Each case there that does not apply to v0.1 is listed in the test file with the reason | test |
| AC-3 | When nothing is in progress, `next` names the next eligible story: Approved, with every story in its `after` list Done, lowest `priority` number first, then lowest id | test |
| AC-4 | Every action says whether the agent can take it or a person must. In unattended mode `next` never returns an action a person must take. It returns Waiting, with what the person must do | test |
| AC-5 | With a feature as the goal, `next` picks that feature's eligible stories in dependency order. When stories remain and none is eligible, it returns Waiting with the reason | test |
| AC-6 | `next` is read only: running it changes no story, checkpoint or evidence, and it reads git without taking git's lock | test |
| AC-7 | With no stories at all, `next` returns Plan, an action the agent can take | test |
| AC-8 | The JSON carries a `schema` number, and a test pins the fields that number promises, so no field is removed or renamed without raising it | test |

## Notes
- Milestone M2. Covers exit criteria 2 and 6, and the first half of exit criterion 13.
- TD-08, TD-26 item 1, TD-34 and TD-43 item 3. The reference loop's cases are ported in general form, and the test file does not name that project. Porting waits for the founder's check that its tooling may be reused (OQ-16).
- AC-7 and AC-8 were added on 2026-12-10 with the rename. `/unleash` plans when there are no stories, and a future dashboard reads the JSON (TD-48 items 6 and 7).

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
