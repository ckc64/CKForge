# DOGGO Stack: Product Requirements

| | |
|---|---|
| Status | Requirements drafted on 2026-12-10. Priorities follow MVP_SCOPE.md, which the founder approved the same day with unattended mode added. Hardening requirements were added the same day after an independent review (TD-35 to TD-41). |
| Date | 2026-12-10 |
| Scope | The product as a whole, with priorities. The v0.1 cut is in [MVP_SCOPE.md](MVP_SCOPE.md). |
| Related | [PRODUCT_VISION.md](PRODUCT_VISION.md), [ARCHITECTURE.md](ARCHITECTURE.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) |

Priority labels: **M** must have for the MVP, **S** should have, **C** could have, **F** future release.

## 1. Summary

DOGGO Stack is an npm package (`npx doggo-stack init`) that installs a disciplined engineering workflow into a git repository for an AI coding agent to follow. It adds four things to the repo: workflow content the agent reads (rules, skills, one reviewer subagent, hooks), a small state model on disk (stories, evidence, memory), a deterministic CLI that decides the next step and records what really happened, and a manifest that makes the install reversible.

DOGGO Stack never calls a model. The agent the developer already uses does all the thinking. DOGGO Stack supplies the process, the memory and the proof.

A developer meets it through two commands in the agent: `/unleash` builds, and `/doghouse` sets up and looks after the install (TD-48).

## 2. Problem

These problems are observed in daily agent use, including in the founder's own hand built loop (called "the reference loop" in these documents) that DOGGO Stack generalises.

| # | Problem | What it costs |
|---|---|---|
| P1 | Agents say work is finished when it is not: tests not run, tests weakened, criteria skipped. | Rework, lost trust, bugs that reach review. |
| P2 | Context does not survive a session. After a clear or a compaction the agent fills gaps from memory. | Repeated explanation, wrong code from stale recall. |
| P3 | Process lives in people's heads and in one repo's custom skills. Each project reinvents it. | Setup time, inconsistent quality, nothing to update. |
| P4 | Tokens are wasted on large always loaded instructions, repeated reading and noisy command output. | Cost, and earlier context decay. |
| P5 | Agents can run destructive or high impact commands without a clear approval rule. | Data loss, bad pushes, unwanted publishes. |
| P6 | Hand built setups cannot be installed, updated or removed safely in another repo. | The workflow stays trapped in the project it was built for. |

## 3. Users

| Persona | Description | Priority |
|---|---|---|
| Solo builder | One developer shipping one to three products with Claude Code every day. Wants speed with proof. The founder is this user. | Primary, v0.1 |
| Small team lead | Two to eight developers who want the same discipline in every repo and every session. | Secondary, after v0.1 |
| Freelancer or agency | Delivers client work and needs a record of what was verified. | Later |

Not a target: developers who want a fully autonomous agent with no review, and organisations that need a hosted, multi tenant platform.

## 4. Goals, measures and non goals

### Goals for v0.1

| # | Goal | Measure |
|---|---|---|
| G1 | A story cannot be marked Done on the agent's word. | Done is only writable by the CLI after it ran the gates itself and they passed on the current code. Proven by automated tests, 100% by construction. |
| G2 | Work resumes after a context clear without re-explaining. | One command or one slash command restores the next action. Injected state is 300 tokens or less. |
| G3 | Installing into an existing repo is safe and reversible. | No existing file is overwritten. `init` then `uninstall` leaves the tree as it was. Tested on fixtures. |
| G4 | DOGGO Stack costs little context. | Fixed overhead per session is about 1,200 tokens or less (rules, skill descriptions, digest). Checked in CI. |
| G5 | Fast first value. | From `npx doggo-stack init` to a first verified story in 30 minutes or less on a small project. |
| G6 | One person can maintain it. | v0.1 ships about 10 CLI commands, 6 skills, 1 subagent, 3 hooks and no runtime dependencies. |

### Non goals

- No LLM execution engine, no API keys, no model calls from DOGGO Stack.
- No hosted service, accounts or telemetry.
- No replacement for the project's test runner, linter, formatter, CI or issue tracker.
- No code index of its own. Code intelligence comes from optional integrations.
- No automatic merge, push to the default branch or force push. Ever.

## 5. User journeys

**J1. New project.** `npx doggo-stack init` in an empty git repo. The developer runs `/unleash` with an idea. With no stories yet, it plans first: the developer answers questions and gets draft stories with testable acceptance criteria. They approve a story in the terminal. `/unleash` then runs the loop: failing test, code, gates, review. The story shows Done only after the CLI recorded passing gates.

**J2. Existing project.** `npx doggo-stack init --dry-run` shows every file DOGGO Stack would add and every entry it would merge. Nothing existing is changed. After `init`, the developer records a baseline of the current checks (some may already fail) and runs one story through the loop. The project's layout, commands and conventions stay as they were.

**J3. Resume after a clear.** A new session starts. A short digest names the active story, its phase, the last gate result and the next action. The agent continues from disk, not from memory.

**J4. Blocked.** A gate fails and the fix attempt fails too. The loop stops, records a blocker with a reason and what the developer should do, and leaves the working tree untouched. The developer resolves it and unblocks.

**J5. Update and remove.** `npx doggo-stack@latest update` replaces only files DOGGO Stack owns and the developer has not edited. `npx doggo-stack uninstall` removes DOGGO Stack files and merged entries and keeps the project's stories and memory unless asked to purge.

**J6. Unattended run.** The developer approves a story in the terminal, switches to a story branch, and starts `/unleash unattended`. The loop builds the story without asking, takes recommended options and logs them, and commits under the project's standing authorisation. It stops when the story is Done, needs a manual sign off, or is blocked, and says which. Nothing was approved, merged or pushed while nobody was watching.

## 6. Functional requirements

### 6.1 Install, update, uninstall

| ID | Requirement | Pri |
|---|---|---|
| FR-101 | `init` detects the project (git, languages, package manager, test and lint commands, existing agent files) and proposes a config. | M |
| FR-102 | `init` shows a full plan (create, merge, skip) and asks for confirmation. `--dry-run` writes nothing. `--yes` skips the prompt. | M |
| FR-103 | `init` never overwrites or deletes an existing file. A path collision is reported and skipped or stops the run. | M |
| FR-104 | Every file DOGGO Stack writes is recorded in a manifest with a content hash and an ownership class: managed, seeded or merged. | M |
| FR-105 | `uninstall` removes managed files that are unmodified, removes only DOGGO Stack's merged entries, and keeps project data by default. `--purge` removes project data after a second confirmation. | M |
| FR-106 | `update` replaces unmodified managed files, never touches seeded files, reports modified managed files without overwriting them, and migrates state with a backup. | M |
| FR-107 | `doctor` reports environment problems, drift from the manifest, integrity of the vendored runtime and version skew. | M |
| FR-108 | All writes are atomic. An interrupted run leaves the old state or the new state, never a mix. | M |
| FR-109 | `init` is idempotent. A second run makes no change. | M |
| FR-110 | Published as one npm package with provenance. No install scripts. | M |
| FR-111 | Optional distribution as a Claude Code plugin. | C |
| FR-112 | Recovery: an unfinished operation is completed or rolled back before any command runs. A lost manifest can be rebuilt. `uninstall` removes only files and entries that still match what DOGGO Stack wrote. | M |

### 6.2 Project state and memory

| ID | Requirement | Pri |
|---|---|---|
| FR-201 | State is plain files in the repo: JSON for what the CLI reads and writes, Markdown for what people and agents read. | M |
| FR-202 | Human readable Markdown lives in a visible folder (configurable), not in a dot folder, so it opens in any Markdown tool including Obsidian. | M |
| FR-203 | A story is one Markdown file: narrative, acceptance criteria with ids, how each criterion is verified, a status line, and a final verification record. | M |
| FR-204 | In flight state (checkpoints, evidence logs, handoff) is local to the machine and ignored by git. The durable record is the story file, the commit and the pull request. | M |
| FR-205 | Memory has three committed files: project digest, decision log, learnings. Each has a size budget. | M |
| FR-206 | A session start digest of 300 tokens or less is produced by the CLI from disk. | M |
| FR-207 | Before a context clear the agent writes a handoff note holding only what the disk does not already say. It is read once on resume, then deleted. | M |
| FR-208 | When memory and disk disagree, disk wins. The agent is told to route from disk after any compaction. | M |
| FR-209 | Optional Obsidian conveniences (wikilinks, vault settings). | C |

### 6.3 Workflow and router

| ID | Requirement | Pri |
|---|---|---|
| FR-301 | `next` works out the next action for the project from disk (stories, checkpoint, git) and explains why. It never relies on the agent's recall. JSON output for skills and hooks, with a `schema` version so that other readers can rely on it (TD-48). | M |
| FR-302 | `status` shows a board of all stories, their phase, blockers and what needs the developer. `status --json` gives the same in the versioned shape a future dashboard reads (TD-48). | M |
| FR-303 | Delivery track for one story: spec, approve, start, build test first, gate, verify criteria, review, done. | M |
| FR-304 | Planning skill: from an idea or an existing PRD to sliced stories with testable acceptance criteria. Asks questions instead of assuming. | M |
| FR-305 | Any phase can be entered from artifacts that already exist. A bug fix does not need a PRD. | M |
| FR-306 | Definition track skills: discovery, PRD, architecture, scope. Discovery to PRD is planned as `sniff` (TD-48). | S |
| FR-307 | Story dependencies and priority decide what `next` picks. | M |
| FR-308 | Blockers: a story can be paused with a reason and what the developer should do. Nothing is reset or deleted on a block. | M |
| FR-309 | Pull request flow: draft PR with the verification table in the body, ready only when CI is green. | S |
| FR-310 | Parallel lanes in separate worktrees with path ownership. | C |
| FR-311 | A story may carry an optional `feature` name and `points`. `status` shows progress per feature and for the project: Done stories over all stories, weighted by points when every story in scope has them. | M |

### 6.4 Verification

| ID | Requirement | Pri |
|---|---|---|
| FR-401 | `gate` runs the project's configured checks itself, in order, fast fail, and records command, exit code, duration, a log file and a fingerprint of the code it ran on. | M |
| FR-402 | Gate output to the agent is a short summary with the first failing lines. The full log is on disk. | M |
| FR-403 | A story reaches Done only when a passing gate exists for the current fingerprint and every acceptance criterion is resolved. | M |
| FR-404 | Each acceptance criterion resolves to one of: covered by a named test that passed in the gate, or manual with a recorded human sign off. | M |
| FR-405 | Criterion kind "driven": the agent exercises the running app and the CLI stores the evidence files. | S |
| FR-406 | Spec lock: approving a story records a hash of its criteria and verification commands. A later change needs a new approval. | M |
| FR-407 | Observed red before green: the CLI records the story's tests failing before the implementation and passing after. Story types that cannot be test first are exempt by declared type. | M |
| FR-408 | Approval and sign off commands work only from an interactive terminal, so the agent cannot run them. | M |
| FR-409 | Baseline for existing projects: checks that already fail are recorded, and a story may not add failures. | M |
| FR-410 | `gate --ci` re-runs the gates in CI and fails the build if the story record does not match. | S |
| FR-411 | Warnings when a diff adds skip markers or loosens assertions. | S |
| FR-412 | Path mapped gates: run only the checks the changed paths need, cheapest first. | S |
| FR-413 | The fingerprint is a hash of the working tree's content, so committing verified work does not make its evidence stale. Evidence is also bound to the gate settings and the locked spec. | M |
| FR-414 | Gate settings are approved by hash from a terminal. A story that changes an existing test, the gate settings, the agent's settings or CI files cannot reach Done until a person confirms it. | M |
| FR-415 | Evidence has three categories: automated, runtime (v0.2) and human. Done claims that every criterion has evidence of its declared kind on exactly this content. Output says "verified", never "correct". | M |

### 6.5 Goal Loop

| ID | Requirement | Pri |
|---|---|---|
| FR-501 | The Goal Loop is: route from disk, do one action, record it, route again, until Done, blocked, waiting or budget reached. | M |
| FR-502 | Human in the loop mode, the default: show the next step and why, ask before each phase. | M |
| FR-503 | Limits: a fixed number of fix attempts per failure (default 1, as in the reference loop), then block. Never skip or weaken a check to pass. | M |
| FR-504 | While a loop is armed, a stop gate keeps the agent working if the story is not verified and not blocked. It never traps the developer: an interrupt always works and a pause command exists. | M |
| FR-505 | Context budget: the loop suggests a clear at a soft token limit, after a compaction, or after one whole story, and writes the handoff first. | M |
| FR-506 | Unattended mode: runs without asking, in a session, headless, or with the agent's own loop or schedule feature. It takes recommended options and logs them, and blocks on any choice that changes what gets built. | M |
| FR-507 | Run mode is an attribute of every workflow skill. Each skill declares the modes it supports and how it behaves in each. The mode comes from the invocation, else from the project default, which is human in the loop. | M |
| FR-508 | Unattended mode never passes a human gate. Story approval and manual sign off stay terminal only. A command on the approval list is denied and the loop blocks, unless a standing authorisation covers it. | M |
| FR-509 | An unattended run starts only from a clean working tree, with one loop per tree, intact hooks and the agent capabilities it needs. | M |
| FR-510 | The CLI counts the limits of a run: stories, fix attempts, time, gate runs and changed files. Reaching one ends or blocks the run. | M |
| FR-511 | Every unattended run leaves a record: mode, limits used, assumptions taken, commands refused and the exit reason. | M |
| FR-512 | The loop's goal is one story by default, or one feature. With a feature, the loop works through that feature's eligible stories in dependency order. Each story is still verified on its own evidence. | M |

### 6.6 Safety and approvals

| ID | Requirement | Pri |
|---|---|---|
| FR-601 | A policy file lists commands that need approval and commands that are never allowed. It is rendered into the agent's native permission rules first, and a guard hook second. | M |
| FR-602 | Defaults require approval for: recursive delete, hard reset and clean, force push, push to the default branch, branch delete, publish, deploy, infrastructure apply or destroy, and database drop or reset. | M |
| FR-603 | Never allowed by default: merging a pull request, force pushing, editing DOGGO Stack's own evidence and manifest. | M |
| FR-604 | Standing authorisations can be declared per project. v0.1 has one: commit on a branch that is not the default branch. Off by default. More kinds later. | M |
| FR-605 | The guard hook fails open on its own errors. The hard check is always in the CLI. | M |
| FR-606 | An unattended commit holds only the content the gate verified. A file that looks like a secret stops it. Adding a dependency and editing the agent's settings need approval. | M |

### 6.7 Agent content (Claude Code first)

| ID | Requirement | Pri |
|---|---|---|
| FR-701 | A constitution of 400 tokens or less, loaded every session, with only the rules that must always hold. | M |
| FR-702 | Six skills in v0.1: `/unleash` (build, review, and where things stand), `/doghouse` (setup and care), `/chew` (plan), `/dig` (debug), `/stay` (handoff) and `/watchdog` (a review on request, by the reviewer subagent). Each within a size budget, with deeper reference in separate files. Names follow TD-48. | M |
| FR-703 | One subagent in v0.1: an independent, read only reviewer with a fresh context, called `watchdog`. | M |
| FR-704 | Three hooks in v0.1: session start digest, pre tool guard, stop gate when a loop is armed. | M |
| FR-705 | DOGGO Stack content never replaces the project's own skills, agents or rules. Its names are words a project is unlikely to use, and a name the project already uses stops the install with a report (TD-48). | M |
| FR-706 | The project's own rules (architecture, coding standards, security) are owned by the project. DOGGO Stack can help draft them once and never rewrites them. | M |
| FR-707 | One output style setting for the whole install, not repeated in every skill. | S |

### 6.8 Adapters and integrations

| ID | Requirement | Pri |
|---|---|---|
| FR-801 | Core logic knows nothing about any one agent. One adapter interface translates content and hook events. | M |
| FR-802 | Claude Code adapter. | M |
| FR-803 | Second adapter (recommended: Codex). | C |
| FR-804 | Cursor, OpenCode, Gemini CLI adapters. | F |
| FR-805 | Integrations are optional descriptors: detect, report compatibility, enable on request. Nothing is installed by default. | S |
| FR-806 | GitHub through the `gh` CLI for the pull request flow. | S |
| FR-807 | RTK, Serena, CodeGraph, Headroom, generic MCP descriptors. | C to F |
| FR-808 | An adapter returns a plan of file operations and never writes or removes anything itself. The manifest records which adapter each entry belongs to. | M |
| FR-809 | A capability table per adapter. `doctor` reports it. Unattended mode is refused when a capability it needs is missing. | M |

## 7. Non functional requirements

| ID | Area | Requirement |
|---|---|---|
| NFR-01 | Safety | No destructive file operation without an explicit confirmation. Tested by round trip fixtures. |
| NFR-02 | Determinism | Given the same files, `next`, `status` and `story done` give the same answer. No hidden state. |
| NFR-03 | Speed | Hook handlers return in 200 ms or less at the 95th percentile, not counting gates. `npx doggo-stack init --dry-run` finishes in a few seconds on a warm cache. |
| NFR-04 | Token cost | Budgets in G4 and FR-701, FR-702, FR-206 are enforced by tests in DOGGO Stack's own CI. |
| NFR-05 | Privacy | No network access at run time. No telemetry. Only `init` and `update` reach npm, through npx. |
| NFR-06 | Portability | Works in any git repo regardless of language. Node 22 or later is the only requirement. macOS and Linux in v0.1. |
| NFR-07 | Compatibility | States the minimum supported Claude Code version. `doctor` warns outside the tested range. |
| NFR-08 | Dependencies | No runtime dependencies in the published package. A short allow list of libraries may be bundled at build time. |
| NFR-09 | Security | No install scripts. Published with provenance. The vendored runtime is readable (not minified) and its hash is checked by `doctor`. |
| NFR-10 | Maintainability | Built test first. Core modules are pure where possible and covered by unit tests. Fixture repos cover install paths end to end. |
| NFR-11 | Honesty of output | DOGGO Stack output states what was run and what was not. It never prints a success it did not observe. |

## 8. Release acceptance for v0.1

See the release criteria in [MVP_SCOPE.md](MVP_SCOPE.md#release-criteria-for-v010). In short: every **M** requirement above has a passing automated test or a recorded smoke scenario, and DOGGO Stack has built at least part of itself and completed one story in a second, different project.

## 9. Risks

| # | Risk | Likelihood | Impact | Response |
|---|---|---|---|---|
| R1 | The agent platform ships the same features natively (goal loops, tasks, memory). | High | Medium | Stay thin. Use native features where they exist. Keep the value in the evidence model and the installer, which platforms are less likely to provide per project. |
| R2 | Crowded field of workflow kits. DOGGO Stack looks like one more prompt pack. | High | High | Lead with the one thing that is checkable: completion gated on observed evidence. Say less, prove more. |
| R3 | The reference loop does not generalise. What works in one repo depends on that repo's lanes, commands and habits. | Medium | High | Second project dogfooding is a release gate (M4). Keep project specific ideas (lanes, client report) out of v0.1. |
| R4 | Install damages an existing repo. | Low | Very high | Manifest, dry run, no overwrite, atomic writes, round trip tests, clean tree recommended. First milestone. |
| R5 | Hook and skill formats change under us. | Medium | Medium | One adapter module owns every format detail. Compatibility range in `doctor`. Enforcement does not depend on hooks. |
| R6 | Gates pass while the tests prove nothing. | Medium | High | Spec lock, observed red, criterion to test mapping, independent reviewer, CI recheck. Stated limit: local checks deter a careless agent, not a determined one. |
| R7 | The loop burns tokens going in circles. | Medium | Medium | Fix attempt cap, no progress detection, blockers, context budget rule. |
| R8 | Scope creep from the full lifecycle vision. | High | High | v0.1 is the delivery loop plus one planning skill. Everything else has a later slot. |
| R9 | Solo maintainer bandwidth. | High | Medium | Size budget in G6. No dependencies to chase. Content changes need no code release. |
| R10 | An unattended run goes wrong with nobody watching: it changes too much, commits the wrong thing or runs a harmful command. | Medium | High | Preconditions, limits counted by the CLI, refusal outside the model, commit isolation and a run record (TD-35). The platform's sandbox is recommended as the real boundary. |

## 10. Assumptions and dependencies

- The developer uses git. v0.1 requires it.
- Node 22 or later is on every machine that runs the hooks.
- Claude Code keeps supporting project level rules, skills, subagents and hooks in roughly their current form.
- The reference loop's ideas and content are the founder's to reuse in an open package.
- These are recorded as questions where they are not confirmed: see [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).

## 11. Requirements that were missing from the brief

Discovery found these gaps. Each is now either decided in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) or listed for the founder in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).

- Who the user is beyond the founder, and whether teams are in scope for v0.1.
- Licence, open source intent and business model.
- Operating systems and the minimum Node and Claude Code versions.
- Whether state is committed or local, and what the durable record of verification is.
- How work that cannot be tested first is verified (docs, config, visual work, native builds).
- What happens with flaky tests, slow suites and projects with no tests.
- The git workflow: branch per story, who may commit, attribution in commits.
- How DOGGO Stack's own prompt content is tested before release.
- A compatibility policy for a fast moving agent platform.
- A stance on telemetry and network access.
- Monorepo support in user projects.
