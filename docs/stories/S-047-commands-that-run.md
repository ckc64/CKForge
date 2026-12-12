---
id: S-047
title: "Commands printed in a form that runs"
type: fix
feature: cli
after: [S-045]
priority: 1
tests: [test/e2e/printed-commands.test.ts, test/unit/content.test.ts]
status: Done
approval: { spec: "sha256:1f17bc2649de9d79727bb124bf2a311b6eb168514c2a0a24b4a5a554165d0fd0", gates: "sha256:be445a53f1c484d03475ecc92003f13b77f8bc5999a4dc310673a8dd572f488f", date: "2026-12-12" }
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
Done on 2026-12-12. Verified on the content with fingerprint sha256:be86f568cfae8590e2390045298979a3f226d9277c2be2a6a65f6388dcee5860.

| Check | Result | Exit | Time |
|---|---|---|---|
| story tests | pass | 0 | 23.4s |
| typecheck | pass | 0 | 0.2s |
| lint | pass | 0 | 0.2s |
| test | pass | 0 | 112.7s |

| Criterion | Kind | Result |
|---|---|---|
| AC-1 | test | test/e2e/printed-commands.test.ts, seen failing, then passing |
| AC-2 | test | test/e2e/printed-commands.test.ts, seen failing, then passing |
| AC-3 | test | test/e2e/printed-commands.test.ts, seen failing, then passing |
| AC-4 | test | test/e2e/printed-commands.test.ts, seen failing, then passing |
| AC-5 | test | test/e2e/printed-commands.test.ts, seen failing, then passing |

Review: no open finding at critical or high, and 3 lower.
Confirmed by a person: test/e2e/doctor.test.ts (changed), test/e2e/gate-approve.test.ts (changed), test/e2e/gate.test.ts (changed), test/e2e/handoff.test.ts (changed), test/e2e/hooks.test.ts (changed), test/e2e/init-gates.test.ts (changed), test/e2e/init.test.ts (changed), test/e2e/limits.test.ts (changed), test/e2e/loop.test.ts (changed), test/e2e/manifest-loss.test.ts (changed), test/e2e/next.test.ts (changed), test/e2e/protected-changes.test.ts (changed), test/e2e/session-digest.test.ts (changed), test/e2e/status.test.ts (changed), test/e2e/story-approve.test.ts (changed), test/e2e/story-by-hand.test.ts (changed), test/e2e/story-done.test.ts (changed), test/e2e/story-new.test.ts (changed), test/e2e/story-start.test.ts (changed), test/e2e/uninstall.test.ts (changed), test/unit/closing.test.ts (changed), test/unit/config.test.ts (changed), test/unit/content.test.ts (changed), test/unit/gate-summary.test.ts (changed), test/unit/guard.test.ts (changed), test/unit/router.test.ts (changed).
<!-- doggo-stack:record:end -->
