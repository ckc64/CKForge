---
id: S-047
title: "Commands printed in a form that runs"
type: fix
feature: cli
after: [S-045]
priority: 1
tests: [test/e2e/printed-commands.test.ts, test/unit/content.test.ts]
status: Draft
---

## Story
As a developer or an agent I want every command DOGGO Stack gives me to work as it is written, so that nobody gets "command not found" and works it out.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | Every command the pinned runtime gives to be run, in its output, its errors, its hooks and the `command` field of `next --json`, starts with `node .doggo-stack/bin/doggo-stack.mjs`, and runs as printed from the project's root | test |
| AC-2 | Where DOGGO Stack is not set up yet, a command it gives starts with `npx doggo-stack` | test |
| AC-3 | The form comes from one place in the code, and a test fails when a message names a command any other way | test |
| AC-4 | The session digest and the gate's summary stay inside their token budgets with the longer form | test |
| AC-5 | The guard, the stop gate and the permission rules judge the printed form as they judged the short one | test |

## Notes
- Milestone M4. Found at the M3a sign off (M3A_SIGNOFF.md).
- In that sign off a session's first try at the bare name failed in six of the seven sessions that ran the CLI.
- The skills and the constitution keep the short `doggo-stack`, which the constitution defines, so that what is always loaded does not grow.
- `docs/UNATTENDED.md` says that the bare name is not on the PATH. It is brought into line here.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
