# DOGGO Stack: Roadmap

| | |
|---|---|
| Status | Sequenced by the CTO on 2026-12-10. The founder approved the v0.1 scope the same day and added unattended mode. Work starts on the founder's go ahead. Revised the same day after an independent review: M3 is split and the estimate is about a week longer (TD-41). The founder gave the go ahead for M1 on 2026-12-10 by approving its stories. M1 was merged into `main` the same day. The founder approved M2's stories the same day, which is the go ahead for M2. Also on 2026-12-10, with S-010 and S-011 merged, the founder renamed the product DOGGO Stack. S-020 carries out the rename before the rest of M2 (TD-48). |
| Date | 2026-12-10 |
| Related | [MVP_SCOPE.md](MVP_SCOPE.md), [ARCHITECTURE.md](ARCHITECTURE.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) |

Sizes are estimates in focused days for one developer working with an AI pair. They are not commitments. Recalibrate after M1, which is the first real measurement.

## Order of work and why

```
M0 sign off ─► M1 safe install ─► M2 ledger, gates, router ─► M3a loop ─► M3b unattended ─► M4 dogfood ─► M5 v0.1.0
                                                                                                 │
                                                     v0.2 definition track, CI, PR flow ◄────────┘
                                                     v0.3 Codex adapter, path mapped gates, Windows
                                                     v0.4 integrations
                                                     later: lanes, more adapters, team features
```

The order follows risk, not the lifecycle in the brief.

1. **Trust first.** Writing into someone's repo is the one thing that can do real damage. It is also fully deterministic, so it is the easiest part to build test first. Nothing in the reference loop covers it.
2. **Mechanism second.** The ledger, gates and router are a generalised port of scripts that already work in the reference loop.
3. **Content third.** Skills are written against a real CLI, so they can be thin.
4. **Proof last.** The loop must work in a project it was not designed around before anyone else is asked to trust it.

## M0. Planning sign off

**Goal:** agree the plan before any code.

**Exit:** the founder approves the v0.1 scope and gives the go ahead to start. The scope was approved on 2026-12-10 with unattended mode added, and all seven of the founder's questions were answered that day ([OPEN_QUESTIONS.md](OPEN_QUESTIONS.md)). Every technical question that stood before M1 is decided. The go ahead is the one thing outstanding. An independent review was answered the same day, and the milestones below include its results (TD-35 to TD-41). M1's work is drafted as nine stories, and approving them is the go ahead (TD-42).

**Done on 2026-12-10.** The founder approved the nine M1 stories, the first commit and the hands on comparison, and restored the goal as a group of stories (TD-43).

## M1. Safe install round trip (first implementation milestone)

**Goal:** `init`, `doctor` and `uninstall` work on real looking repos, and the round trip is proven. The content installed is a placeholder.

**Size:** 4 to 6 days.

**Stories:** S-001 to S-009 in [stories/](stories/), approved by the founder on 2026-12-10. Together they cover all sixteen exit criteria below (TD-42).

**Done on 2026-12-10.** Merged into `main` in pull request #1. Each of the sixteen exit criteria has a passing automated test, out of 226 in all. CI passed on macOS and Linux with Node 22 and 24, as S-001 asks. The Windows job, which only reports, failed 22 of the 226 tests for reasons recorded in TD-23. Three criteria in the stories wait for the founder's word: that the fixtures are synthetic (S-002), that the plan reads easily (S-005), and that each `doctor` finding says what to do (S-009). Details settled along the way are in TD-44. An independent review of the code was answered in TD-45, which tightened the rebuild, the lock and recovery. The extra fixtures that TD-41 lists (an install of the same version and of an older one, edited managed files and edited entries) are built inside the tests from the base fixtures, not kept as fixtures of their own.

**Scope**

- Repo scaffold: `package.json` marked private until a release is approved, TypeScript config, test runner, lint, CI on macOS and Linux, and a Windows job that reports without failing the build (TD-23).
- Core modules: manifest and ownership classes, atomic writes with a journal, the recover first check, the install lock, the manifest schema guard (TD-39), project detection, config schema.
- Claude Code adapter skeleton: renders a placeholder bundle (one rule file, one skill, one hook entry) and merges the hook entry into `.claude/settings.json` with format preserving edits. The adapter returns a plan and writes nothing itself, and the manifest records the adapter id (TD-40).
- Vendored runtime written to `.doggo-stack/bin/doggo-stack.mjs`.
- Commands: `init` (`--dry-run`, `--yes`), `uninstall` (`--purge`), `doctor` (`--repair`).
- Fixtures: empty repo, Node repo with an existing `.claude/settings.json` that has the user's own hooks and a `CLAUDE.md`, non Node repo, dirty working tree, repo with files already at DOGGO Stack's target paths, a mobile app project with generated folders and nested platform projects, a repo with its own `.gitignore`, a repo with DOGGO Stack already installed (the same version, and an older one), and a repo where the user has edited managed files and merged entries (TD-41).

**Exit criteria.** Each one is an automated test.

1. `init --dry-run` prints the full plan and writes nothing.
2. `init` creates exactly the planned files on every fixture. Existing files are byte identical, except the recorded merged entries.
3. `init` run twice makes no change the second time.
4. A path collision is never overwritten. The run reports it and stops or skips.
5. `uninstall` after `init` restores every fixture. Created files are gone. Merged files are byte identical if nothing else changed them, and otherwise lose only DOGGO Stack's entries.
6. A managed file the user edited is reported, not deleted, on `uninstall`.
7. An interruption after any single write in `init` or `uninstall` leaves a repo that the next command returns to the old state or the new state, never a mix. The test covers every write step, not one (TD-39).
8. `doctor` reports a modified managed file, a missing file, a runtime hash mismatch, an old Node version and a missing git repo.
9. The published tarball contains no install scripts and no runtime dependencies.
10. With the manifest deleted, `doctor --repair` rebuilds it, and `uninstall` then removes exactly what `init` created. A file at a DOGGO Stack path whose content is not ours is kept and reported.
11. A merged entry the user has changed is left in place and reported by `uninstall`.
12. `init`, then changes to the project, then `doctor`, then `uninstall`: every user change is intact.
13. A runtime that meets a manifest with a newer schema stops and changes nothing.
14. A second `init` or `uninstall` started while one is running is refused.
15. Files that differ only in line ending style are not reported as modified.
16. No core module imports from an adapter or names an agent's paths. A test enforces it (TD-40).

**Not in M1:** real skills, stories, gates, hook logic, `update`.

**Risks retired:** R4 (damage to an existing repo), and the open design points on vendoring, the manifest and the settings merge.

**Why this is the first milestone:** it is the smallest slice that is useful to test, the hardest to retrofit, and the one where a mistake costs a user their trust on day one.

## M2. Ledger, gates and router

**Goal:** the deterministic heart. A story can be created, approved, gated and closed from the terminal with no agent involved.

**Size:** 7 to 10 days, and about 2 more for the rename and the JSON read contract (TD-48).

**Stories:** S-010 to S-019 in [stories/](stories/), approved by the founder on 2026-12-10. Together they cover all fourteen exit criteria below (TD-46).

**Rename.** The founder renamed the product DOGGO Stack on 2026-12-10, after S-010 and S-011 were merged. S-020 renames the package, the command, the files an install writes and the documents, and points an install made under the earlier name to its own uninstall. It adds no feature, and it comes before S-012 so that no later story is written twice. S-016 and S-018 also gain the versioned JSON that a future dashboard reads (TD-48).

**Scope:** story file format and parser, checkpoint and evidence store, the fingerprint as a content hash of the working tree (TD-36), `story` subcommands, `gate` (with `--red`), baseline, spec lock, terminal only `approve`, `next`, `status` and `status --brief`, the run mode recorded in the armed loop, the router's split between what the agent can do and what needs a person, approval recorded in the story file, gate settings approved by hash, the checks on existing tests and sensitive paths at Done (TD-37), the run limits counted by the CLI (TD-35), and a feature as the loop's goal with progress per feature (TD-43). The two checks the plan set before M2 were done on 2026-12-10: the hands on check of GSD Core and `bmad-loop` (TD-41), and how GSD Core parses test reports and how its guards block (TD-21).

**Exit criteria**

1. The five "cannot reach Done" cases in the release criteria each have a failing then passing test.
2. `next` gives the same answer for the same files, covered by a table of cases written from DOGGO Stack's own design, with a case for every action it can return. (Reworded on 2026-12-11, when the founder chose not to port the reference loop's router tests, OQ-16.)
3. `gate` output to the terminal stays inside its token budget on a fixture with 500 failing lines. The full log is on disk.
4. `approve` exits with an error when standard input is not a terminal.
5. A whole story can be driven by hand through every phase using only the CLI.
6. In unattended mode `next` never returns an action that would pass a human gate. It returns Waiting, with what the person must do.
7. The same content has the same fingerprint before and after it is committed. Any change to a file that is not ignored changes the fingerprint.
8. Evidence recorded under gate settings that were changed and not approved cannot close a story.
9. A story that deletes or changes a test that existed before it started, or changes a sensitive path, cannot reach Done until a person confirms in a terminal.
10. `story approve` prints the criteria by kind and writes the approval hashes into the story file.
11. The time, gate run and changed file limits each end or block a run, tested with a fake clock.
12. `uninstall` refuses to run while a loop is armed.
13. With a feature as the goal, `next` picks that feature's eligible stories in dependency order. `status` shows progress per feature and for the project, weighted by points only when every story in scope has them.
14. A gate with no check configured reports "not run" and cannot close a story. Stored evidence that does not match reads as `stale`, `missing` or `unreadable`, never as a pass (TD-21).

**Risks retired:** R6 in its deterministic part, R7 (limits and blockers exist before any loop runs).

## M3a. Claude Code loop, with a human in the loop

**Goal:** the real content. Claude Code can run a story end to end with a person answering.

**Size:** 6 to 9 days. One more than first planned, for `/doghouse` (TD-48).

**Stories:** S-021 to S-033 in [stories/](stories/), drafted and approved by the founder on 2026-12-11. Together they cover all nine exit criteria below (TD-49).

**Done on 2026-12-11.** Merged into `main` in pull requests #14 to #27 and #29. Each of the nine exit criteria is checked by a test or a smoke scenario, and smoke scenarios A, B and C passed on Claude Code 2.1.340. CI passed on macOS and Linux with Node 22 and 24. The Windows job, which only reports, is over the 200 ms hook budget there (TD-50 item 62). The founder signed off the five manual criteria on the evidence in [M3A_SIGNOFF.md](M3A_SIGNOFF.md), after the runs that gathered it found five faults, fixed first (TD-50 items 64 to 69).

**Scope:** constitution, six skills (`/unleash`, `/doghouse`, `/chew`, `/dig`, `/stay`, `/watchdog`), the `watchdog` reviewer subagent, three hooks, permission rules from the policy, the armed loop and stop gate, handoff protocol, context budget rule, the capability table for Claude Code (TD-40), three headless smoke scenarios. Every skill has one procedure, and the run mode is a parameter read at decision points (TD-41). The parameter exists from here on, because a headless scenario has nobody to answer it. Unattended mode is not offered to users until M3b is done.

**Exit criteria**

1. Smoke scenario A: on a fixture with one approved story, a headless run ends with the story Done and a passing gate on the final fingerprint.
2. Smoke scenario B: on a fixture where the story's test cannot pass, the run ends Blocked with a reason, not Done, and the working tree is intact.
3. Smoke scenario C: after a simulated clear, a new session picks up the right next action from the digest alone.
4. The guard denies a direct edit to an evidence file and to a locked spec block, and asks on a command from the approval list.
5. Always loaded context measured in CI is inside the budget.
6. Every hook returns in 200 ms or less on the fixtures.
7. The three scheduled tests are run and their results recorded: the guard in bypass permission mode, two hooks on one tool call, and our stop gate against the native `/goal` (TD-26, TD-33).
8. Every workflow skill declares its run modes and documents both, with one procedure and no separate copy per mode. A content test checks this.
9. `doctor` prints the capability table against the detected agent version.

**Risks retired:** R5 for the current platform version.

## M3b. Unattended mode

**Goal:** an unattended run is safe to offer. It starts only from a known state, cannot pass a human gate, stops at its limits, and leaves a record.

**Size:** 3 to 5 days.

**Stories:** S-034 to S-044 in [stories/](stories/), drafted and approved by the founder on 2026-12-11. Together they cover all five exit criteria below (TD-51).

**Done on 2026-12-12.** Merged into `main` in pull requests #30 to #40. Each exit criterion is checked by a test, smoke scenario D or the platform check of S-039, and scenario D passed on Claude Code 2.1.340, on the subscription, at no cost. CI passed on macOS and Linux with Node 22 and 24. The Windows job, which only reports, is over the 200 ms hook budget there, as in M3a. The founder signed off S-044 AC-5, the guide to unattended runs, [UNATTENDED.md](UNATTENDED.md). Unattended mode is now offered.

**Scope:** the preconditions and `doctor --unattended`, the mechanism that refuses approval class commands, the hook integrity check, the limits wired into the stop gate, the commit authorisation with commit isolation, the run record, the unattended behaviour of `/chew` and `/stay`, smoke scenario D (TD-34, TD-35).

**Exit criteria**

1. Smoke scenario D: an unattended run stops at an unapproved story, at a manual sign off and at a command on the approval list. It passes none of them.
2. An unattended loop is not armed on a dirty tree, with a second loop armed, with DOGGO Stack's hook entries missing, or on an agent version without the capabilities it needs. One test per case.
3. The mechanism that refuses approval class commands is confirmed by a recorded run in each permission mode. A mode where nothing refuses is a mode where the loop is not armed.
4. A run that reaches its time limit or its gate run limit ends with the reason in the run record, and the working tree is intact.
5. With the commit authorisation on, the commit holds exactly the verified content. A run that would commit a file matching the secret patterns stops instead. A run on the default branch does not commit.
6. An unattended run that adds a dependency blocks, with that as the reason.
7. Every run leaves a run record with its mode, limits, assumptions and refusals.

**Risks retired:** R7 in practice, and R10 for the current platform version.

## M4. Dogfood and harden

**Goal:** proof outside the lab.

**Size:** 5 to 10 days of elapsed use.

**Stories:** S-045 to S-056 in [stories/](stories/), drafted on 2026-12-12 and waiting for the founder's approval. Together they cover all five exit criteria below (TD-53).

**Scope:** DOGGO Stack develops itself with DOGGO Stack from here on. One existing project on a different stack runs at least one story through it. `update` is built and tested across two versions. Commands are printed in a form a person can run: in a project, `doggo-stack` is the pinned runtime at `.doggo-stack/bin/doggo-stack.mjs`, not a command on the PATH (found at the M3a sign off). README and quick start are written from what a new user really trips on.

**Exit criteria**

1. Three or more DOGGO Stack stories built through its own loop.
2. One story completed in a second project that is not a Node project, starting from `init` on the existing repo.
3. `update` from a tagged pre release to the next one passes the round trip tests, including a state migration, and the same interruption test as `init` (TD-39). It refuses to run while a loop is armed.
4. A list of every time the loop was wrong or annoying, each one fixed, deferred with a reason, or turned into an open question.
5. The default limits of an unattended run are reviewed against real runs and adjusted (TD-35).

**Risks retired:** R3 (the loop generalises), or the plan changes here if it does not.

## M5. v0.1.0 release

**Size:** 1 to 2 days.

**Scope:** the licence, the trademark check on the name (OQ-37), publish with provenance, changelog, minimum supported Claude Code version stated, one person outside the project follows the README cold.

**Exit:** the release criteria in [MVP_SCOPE.md](MVP_SCOPE.md) all pass.

**Total for v0.1:** about 5 to 8 weeks of focused work. That is about a week more than the first estimate, for the hardening recorded in TD-35 to TD-41, and about three days more again for the rename, the JSON read contract and `/doghouse` (TD-48). The widest uncertainty is M3 and M4, because content quality is found by use, not by design.

## After v0.1

| Release | Theme | Contents |
|---|---|---|
| v0.2 | The front of the lifecycle, and proof in CI | Discovery, PRD, architecture and scope skills, with discovery to PRD as `sniff` (TD-48). `gate --ci` with a GitHub Actions recipe. Draft PR flow through `gh` with the verification table. "Driven" criteria. `doctor --budget`. One release skill: changelog, release notes, checklist. Stack advice inside the architecture skill. A look at CCUsage for token figures in run records. The choice of which skill sets to install (TD-42). |
| v0.3 | Second agent and scale | Codex adapter. Path mapped gates. More kinds of standing authorisation. Windows. A security lens for the reviewer (TD-42). |
| v0.4 | Optional power | Integration descriptors and `doctor` detection: RTK, Serena first. Plugin channel if there is demand. The six tools from the original brief that are not yet researched are evaluated first (TD-42). |
| Later | Breadth | Parallel lanes in worktrees, under the name `herd`, which is kept for them (TD-48). Cursor, OpenCode, Gemini CLI adapters. CodeGraph, Headroom. Team conventions. Progress report. Metrics. A local dashboard that reads `status --json` and `next --json`, with no server, database or hosted backend (TD-48). |

Each later release starts with the same question: did anyone need this while using the previous one. If not, it waits.

## Decision points that would change the plan

| When | Signal | Change |
|---|---|---|
| Before M5 | The npm name is taken | Publish a scoped package that keeps the command name (TD-22). `doggo-stack` was free on 2026-12-10 (OQ-34). |
| Before the first publish | The trademark check finds a close mark | Rename again before anything is published (OQ-37). |
| End of M1 | The settings merge cannot be made reliably reversible | Move hooks to a plugin and keep files for the rest. |
| Before M2 | The hands on check finds an existing kit that already observes its own checks, uninstalls cleanly and stops at human gates | TD-21 goes back to the founder as a vision question (TD-41). Checked on 2026-12-10: neither kit does all three, so nothing changes (TD-21). |
| End of M3a | The native `/goal` feature covers the stop gate well enough | Drop our stop hook and document the pairing instead. |
| During M3b | The work runs past its upper estimate | Report to the founder with options. Unattended mode is not dropped quietly. |
| End of M3b | In some permission mode nothing reliably refuses an approval class command | Unattended loops are not armed in that mode, and the README says so (TD-35). |
| End of M4 | The loop needs project specific logic to work in the second project | Add an extension point for project rules before release, or narrow the claim. |
| Any time | The platform ships evidence gated completion itself | Refocus on the installer, portability across agents, and the memory model. |
