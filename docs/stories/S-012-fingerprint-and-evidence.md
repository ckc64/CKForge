---
id: S-012
title: "The fingerprint and the local evidence store"
type: feature
feature: ledger
after: [S-011]
priority: 1
tests: [test/unit/fingerprint.test.ts, test/unit/evidence.test.ts]
status: Approved
---

## Story
As a developer I want every piece of evidence tied to the exact content it was recorded on so that a result from before my last edit can never count.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | The fingerprint of the working tree is the same before and after its content is committed | test |
| AC-2 | Changing, adding or removing any file that git does not ignore changes the fingerprint. An ignored file, DOGGO Stack's local state and the stories and memory folders do not | test |
| AC-3 | Working out the fingerprint writes nothing into the repository's `.git` folder | test |
| AC-4 | After one file changes, the next fingerprint hashes that file and no other | test |
| AC-5 | Checkpoints and evidence are kept under `.doggo-stack/local/` through the safe writes of S-003. Each evidence record carries the fingerprint, the gate settings hash and the spec hash | test |
| AC-6 | Evidence whose bindings no longer match reads as `stale`, absent evidence as `missing` and a damaged record as `unreadable`. None of them counts as a pass | test |

## Notes
- Milestone M2. Covers exit criterion 7 and the second half of exit criterion 14.
- TD-36 items 1 to 3. The fingerprint is kept file by file, so that S-014 can record the content at a story's start, and S-015 and S-017 can tell which files a story changed.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
