---
id: S-028
title: "The session start digest"
type: feature
feature: hooks
after: [S-025]
priority: 2
tests: [test/e2e/hooks.test.ts]
status: Approved
---

## Story
As a developer I want each new session to start knowing where the work stands, from the files, so that the agent never works from a stale memory.

## Acceptance criteria
| ID | Criterion | Verified by |
|---|---|---|
| AC-1 | The session start hook that `init` registers prints `status --brief`, in 300 tokens or less | test |
| AC-2 | When a handoff note is there, the digest includes it, and the note is then deleted under the project's lock, so it is read once | test |
| AC-3 | After a compaction the digest says so, and says to route from disk with `next` and to consider a clear | test |
| AC-4 | The hook fails open: on any error of its own it prints nothing and exits successfully, and the session goes on | test |
| AC-5 | It returns in 200 ms or less on the fixtures | test |

## Notes
- Milestone M3a. Covers part of exit criterion 6, and with S-025 makes smoke scenario C possible.
- TD-13, TD-02, FR-206 and FR-208. A hook that writes state takes the lock and waits at most half a second for it (TD-45).
- The hook entry has been installed since M1, calling `doggo-stack hook claude-code SessionStart`, which did nothing until now.
- Built on 2026-12-11. What was settled while building it is in TD-50 items 31 to 33.
- After the M3a sign-off runs (TD-50 items 67 and 68): with a loop armed, the word after a compaction says to hand over to `/stay` before the next action, and the note is not shown to a session that is resumed or compacted.

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
