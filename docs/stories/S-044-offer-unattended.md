---
id: S-044
title: "Offer unattended mode"
type: feature
feature: unattended
after: [S-034, S-035, S-036, S-037, S-038, S-039, S-040, S-041, S-042, S-043]
priority: 3
tests: [test/unit/content.test.ts]
status: Done
---

## Story
As a developer I want to be told that `/unleash` can run unattended, and how to start such a run safely, so that I can leave a story running once DOGGO Stack has shown it is safe to.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | The CLI's help lists the values of `--mode`, `hitl` and `unattended` | test |
| AC-2 | `/unleash`'s description or argument hint names unattended mode, and the always loaded context stays inside its budget, measured in CI | test |
| AC-3 | A short guide, `docs/UNATTENDED.md`, says what an unattended run does and never does, and names `doctor --unattended`, the commit authorisation, the permission modes where a refusal was seen, the sandbox, and a platform cap for a headless run. It never recommends the bypass permission mode. A content test checks each is named | test |
| AC-4 | The test that checked unattended mode was not offered (S-027 AC-5) now checks that it is offered as above | test |
| AC-5 | The guide reads clearly to a developer who has not used DOGGO Stack, and says plainly what an unattended run will not do | manual |

## Notes
- Milestone M3b.
- TD-41 item 2, TD-50 item 27 and PRD journey J6.
- It is built last. The mode is offered only once the other M3b stories are Done, so their exit criteria pass first.
- AC-5 is manual because how the guide reads takes a person's judgement. The founder signs it off at the end of M3b. The README of M4 points to the guide.
- Built on 2026-12-12. TD-52 items 51 to 55. Before the founder's reading, a fresh agent that knew nothing of DOGGO Stack read the guide once and named what was unclear: words used before they were explained, how to stop a run part way, the gates' approval, and a time limit on macOS. Each was put right.
- AC-5 signed off by the founder on 2026-12-12, on the guide as merged: it reads clearly to a developer who has not used DOGGO Stack, and says plainly what an unattended run will not do.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
