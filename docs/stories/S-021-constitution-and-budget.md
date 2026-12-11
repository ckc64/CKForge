---
id: S-021
title: "The constitution and the context budget"
type: feature
feature: skills
after: []
priority: 1
tests: [test/unit/content.test.ts]
status: Approved
---

## Story
As a developer I want the rules that must always hold loaded in every session, in as few tokens as possible, so that the agent keeps to the workflow without filling its context.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | `init` installs the constitution as `.claude/rules/doggo-stack.md`, in place of the placeholder. It holds only the workflow's invariants: route from disk with `next`, after a compaction too; let the CLI record every result, and only the CLI write Done; never edit DOGGO Stack's evidence, local state or the parts of a story file the CLI owns; never delete, skip or loosen a test to pass; and leave approve, sign off and unblock to a person at a terminal | test |
| AC-2 | The constitution says that `doggo-stack` in the CLI's output means the project's pinned runtime, `node .doggo-stack/bin/doggo-stack.mjs`, which skills and hooks call, never `npx` | test |
| AC-3 | A test in CI counts the tokens of what is always loaded and fails past its budget: the constitution 400 tokens or less, the six skill descriptions 450 in all, the reviewer's description 50 and the session digest 300, about 1,200 in all | test |
| AC-4 | Each skill's body is 1,500 tokens or less, with deeper reference in separate files read only when needed. The same test checks it as each skill is added | test |
| AC-5 | A content test fails if a workflow skill does not declare its run modes in its front matter, lacks its one Modes table, or carries a separate procedure for a mode | test |
| AC-6 | Every `doggo-stack` command that the constitution or a skill names exists and takes the options shown. A content test checks them against the CLI's own list of commands | test |
| AC-7 | No rule of the constitution is written again in a skill. A content test checks that no sentence of the constitution appears in a skill | test |

## Notes
- Milestone M3a. Covers exit criteria 5 and 8.
- TD-14, TD-34 item 3, TD-41 item 3 and ARCHITECTURE section 9. Tokens are counted with the same estimate as the gate's summary.
- The content tests of AC-4 to AC-7 cover every skill that later stories add, so each skill story is held to them without saying so again.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 1 to 6. The constitution is 789 characters, about 263 tokens.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
