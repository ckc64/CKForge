---
id: S-004
title: "Manifest: ownership classes, hashes and the schema guard"
type: feature
feature: installer
after: [S-003]
priority: 1
tests: [test/unit/manifest.test.ts]
status: Done
---

## Story
As a developer I want DOGGO Stack to keep an exact record of what it put in my repo so that it can update and remove its own files and never mine.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | Each entry records the path, the ownership class (managed, seeded or merged), a content hash and the adapter id | test |
| AC-2 | A merged entry also records the exact text that was added | test |
| AC-3 | Two copies of a text file that differ only in line ending style have the same hash | test |
| AC-4 | The manifest states its schema version and the runtime version that wrote it. A runtime that meets a newer schema stops and changes nothing | test |
| AC-5 | The manifest is the last file written in an operation. An interrupted operation never leaves a manifest that lists a file that is not there | test |

## Notes
- Milestone M1. Covers exit criteria 13 and 15.
- TD-05. TD-39, items 3, 6 and 8. TD-40, item 5.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
