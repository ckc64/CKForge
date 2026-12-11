---
id: S-033
title: "The scheduled checks of the platform"
type: chore
feature: platform
after: [S-029, S-030, S-032]
priority: 3
tests: [test/scenario/platform.test.ts]
status: Approved
---

## Story
As the maintainer I want the questions that Claude Code's documentation leaves open answered by real runs, so that the design rests on what the platform does rather than on what we assume.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | A scenario run in the bypass permission mode shows whether the guard still denies a protected edit. The result is written into TD-33, and what `doctor` says follows it | test |
| AC-2 | A scenario run with a second hook that rewrites the tool's input on the same call shows whether the guard still decides on what will run | test |
| AC-3 | The same small story is run once with DOGGO Stack's stop gate and once with the native `/goal` and the stop gate off, and both results are recorded | test |

## Notes
- Milestone M3a. Covers exit criterion 7.
- TD-33 and TD-26, ARCHITECTURE section 6, and cut line 1 in MVP_SCOPE.md. The runs use S-032's runner and its cap, in disposable fixtures, on the subscription, so they cost nothing.
- Whether to keep the stop gate or pair the loop with `/goal` is a technical decision, made from AC-3's result and recorded in the decisions.
- Run on 2026-12-11 with `npm run platform-checks`, on Claude Code 2.1.340 with Sonnet, using about 1.10 US dollars of Claude Code's estimate, on the subscription, so nothing was billed. The results are in TD-33, and in TD-50 items 60 to 62. In the bypass mode the guard still refused the write. A second hook's rewrite got past the guard, and only the settings' deny rules judged it. The stop gate stays: `/goal` reached Done as well, but held a stop nine times while the story waited on a person. The stop gate now holds a stop with `additionalContext`, so the person no longer sees each held stop as a hook problem.
- Not checked headless: whether a guard "ask" and an ask rule in the settings make one prompt or two, since a headless run cannot prompt. Nothing turns on it: either way a person is asked.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
