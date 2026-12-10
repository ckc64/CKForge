---
id: S-020
title: "The rename to DOGGO Stack"
type: chore
feature: rename
after: [S-011]
priority: 1
tests: [test/unit/package.test.ts, test/e2e/build.test.ts, test/e2e/init.test.ts, test/unit/old-name.test.ts, test/e2e/legacy.test.ts]
status: Done
---

## Story
As the founder I want the product, its command and everything it writes to carry the name DOGGO Stack so that the name people see is the one they install, and nothing of the earlier name is left behind.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | The package and its command are `doggo-stack`. The build writes `dist/doggo-stack.mjs`, and `node dist/doggo-stack.mjs --version` prints the package version | test |
| AC-2 | `init` writes only DOGGO Stack's paths: `.doggo-stack/` with the runtime at `.doggo-stack/bin/doggo-stack.mjs`, `.claude/rules/doggo-stack.md`, the placeholder skill `doghouse`, and entries marked `doggo-stack` | test |
| AC-3 | Every test that passed before the rename passes after it, under the new names. None is removed or loosened | test |
| AC-4 | A test fails if the earlier name appears in the code, the tests, the build, the content or the documents, except in the files that recognise an earlier install and the records kept as written | test |
| AC-5 | In a project that holds an install made under the earlier name, `init` stops and writes nothing, and `doctor` reports the install. Both say to run `node .ckforge/bin/ckforge.mjs uninstall`. `uninstall`, with nothing of DOGGO Stack's to remove, says the same and changes nothing | test |

## Notes
- Milestone M2, between S-011 and S-012. It adds no feature. Written on 2026-12-10 from the rename proposal's list of what "done" means, after the founder's word to rename everything to DOGGO Stack (TD-48).
- No criterion of S-001 to S-019 changes meaning. S-016 and S-018 gain the versioned JSON that a future dashboard reads (TD-48 item 7).
- The records kept as written are the entries before TD-48, the two review prompts, the original brief, and the open questions where they say what happened (TD-48 item 9).
- The GitHub repository was renamed the same day, first to `DOGGO` and then to `doggo-stack`. GitHub forwards the old addresses.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
