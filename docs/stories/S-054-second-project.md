---
id: S-054
title: "One story in a second project"
type: chore
feature: dogfood
after: [S-046, S-047]
priority: 2
tests: []
status: Draft
---

## Story
As the founder I want DOGGO Stack to take a story to Done in a project that is not a Node project, so that I know the loop is not shaped to its own repository.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | In an existing project that is not a Node project, chosen by the founder, `init` runs on the repository as it stands, gates are set from the project's own checks and approved, and the project's checks give the same result as before | manual |
| AC-2 | One real story there goes from Draft to Done through `/unleash`, with its record written by the CLI | manual |
| AC-3 | Nothing in DOGGO Stack had to be changed for that project alone. Anything that did is in `docs/FRICTION.md` with its outcome | manual |

## Notes
- Milestone M4. Covers exit criterion 2, and MVP_SCOPE release criterion 7. It retires R3.
- All three are manual, because the work is in another repository, where this one's tests cannot see it. Claude gathers the evidence, and the founder gives the verdict.
- This repository is public, so the project is not named here unless the founder says so.
- The work is done on a branch of that project. If the loop needs logic made for that project, the plan changes here: the roadmap's decision points say how.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
