---
id: S-010
title: "Story files: the format, the parser and `story new`"
type: feature
feature: ledger
after: []
priority: 1
tests: [test/unit/story-file.test.ts, test/e2e/story-new.test.ts, test/unit/fsx.test.ts]
status: Done
---

## Story
As a developer using DOGGO Stack I want each story kept as one readable Markdown file that the CLI can check so that people, agents and the CLI all work from the same record.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | A story file with the front matter of TD-25 and TD-43 and a criteria table is read into its fields and its criteria | test |
| AC-2 | An unknown field, a missing required field or a value of the wrong kind is refused, with the file, the field and what is wrong | test |
| AC-3 | Every criterion has a unique id and a kind, `test` or `manual`. Any other kind is refused | test |
| AC-4 | The CLI writes its own fields, `status` and `approval`, and the record block without changing any other byte of the file | test |
| AC-5 | A story file with Windows line endings reads the same as one with Unix line endings | test |
| AC-6 | `story new "<title>"` creates a Draft story at the next free id in the stories folder, and never overwrites a file | test |

## Notes
- Milestone M2. Serves exit criteria 5, 10 and 13.
- TD-25, TD-36 item 4 and TD-43. The YAML library is chosen here. It is the second and last library that TD-04 allows to be bundled. As TD-44 does for JSON, the CLI writes its own fields as whole lines and never rewrites the author's text.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
