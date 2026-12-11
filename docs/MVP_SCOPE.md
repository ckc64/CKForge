# DOGGO Stack: MVP Scope

| | |
|---|---|
| Status | Approved by the founder on 2026-12-10, with one addition: unattended mode joins v0.1 beside human in the loop (TD-34). Hardened the same day in answer to an independent review (TD-35 to TD-41). No feature was added or removed. The agreed features check more before they trust. |
| Date | 2026-12-10 |
| Related | [PRD.md](PRD.md), [ROADMAP.md](ROADMAP.md), [ARCHITECTURE.md](ARCHITECTURE.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) |

## The MVP in one sentence

v0.1 lets one developer install DOGGO Stack into a new or existing git repo, turn an idea into approved stories, and have Claude Code build each story test first, where a story reaches Done only when the CLI itself has watched the checks pass on the current code.

The loop runs in two modes: with a human in the loop, or unattended.

Working name for the release: **the Verified Story Loop**.

## Why this slice

1. **It is the part nobody can fake.** Planning skills are prompt content. Many kits have them. A completion gate that the agent cannot write to is a mechanism, and it is checkable.
2. **Engine before content.** Once the installer, the state model and the router exist, each new skill is a Markdown file. The reverse order gives a prompt pack with nothing holding it together.
3. **The reference loop already proves the idea in one repo.** What is unproven is that it installs safely somewhere else and still works there. v0.1 exists to prove exactly that.
4. **It is small enough for one person.** See the size budget below.

This is a deliberate cut against the brief. The brief describes twelve lifecycle steps, six subagents and seven integrations. v0.1 ships one planning skill, the delivery loop, one subagent and no integrations. The rest has a slot in the roadmap. The reasons are in [ARCHITECTURE.md](ARCHITECTURE.md) sections 2 and 4. The founder approved this cut on 2026-12-10 (OQ-14) and added one thing back: unattended running.

The founder's original brief, shared later, lists more: sixteen skills, eight subagents and twelve integrations ([reference/ORIGINAL_BRIEF.md](reference/ORIGINAL_BRIEF.md)). Against it the cut is the same in kind. TD-42 gives every item of the original a place, and put one question to the founder, who answered it the same day: a goal can be a group of stories (TD-43).

## Must have (v0.1)

### Installer and lifecycle

| Capability | Lives in | Notes |
|---|---|---|
| `init`: detect, plan, confirm, apply | CLI | `--dry-run`, `--yes`. Never overwrites. Idempotent. |
| Manifest with ownership classes | `.doggo-stack/manifest.json` | managed, seeded, merged. Content hashes. |
| `uninstall` | CLI | Round trip leaves the tree as it was. Keeps project data unless `--purge`. `--dry-run` shows what would go. |
| `update` | CLI | Replaces unmodified managed files only. Reports the rest. |
| `doctor` | CLI | Environment, drift, runtime integrity, version skew. |
| Vendored, pinned runtime | `.doggo-stack/bin/doggo-stack.mjs` | Hooks and skills call this, not `npx`. |
| Recovery | CLI | An unfinished operation is completed or rolled back before any command runs. `doctor --repair` rebuilds a lost manifest. `uninstall` removes only what still matches. See TD-39. |

### State and router

| Capability | Lives in | Notes |
|---|---|---|
| Project config | `.doggo-stack/config.json` | Gates (ordered commands), paths, policy, loop limits. |
| Stories | `docs/stories/S-nnn-slug.md` (path configurable) | Criteria with ids, status line, final verification record. Optional `feature` and `points` (TD-43). |
| `story new, approve, start, block, unblock, verify, signoff, review, done` | CLI | `approve`, `unblock` and `signoff` work only in an interactive terminal. |
| Spec lock | CLI | Hash of criteria and verification commands at approval, recorded in the story file (TD-36). |
| `gate` | CLI | Runs checks itself. Records exit codes, log, fingerprint. `--red` records the expected failure. `gate baseline` records, in a terminal, the checks that fail before any story starts. Gate settings are approved by hash from a terminal (TD-37). |
| Baseline | CLI | Known failing checks in an existing project. |
| Protection of tests and settings | CLI | A story that changes an existing test, the gate settings, the agent's settings or CI files needs a person to confirm at sign off. See TD-37. |
| Run limits | CLI | Stories, fix attempts, time, gate runs and changed files, counted by the CLI. See TD-35. |
| `next` and `status` | CLI | Router and board. `status --brief` is the session digest. |
| `handoff` | CLI | Keeps the note for the next session in the local state, within a size limit. The digest shows it once. See TD-49. |
| Goal as a feature | CLI and `/unleash` | The loop's goal is one story by default, or one feature. `status` shows progress per feature and for the project. See TD-43. |

### Content for Claude Code

| Capability | Kind | Notes |
|---|---|---|
| Constitution | Rule file, always loaded | 400 tokens or less. Workflow invariants only. |
| `/unleash` | Skill, the main command | One story or feature through the loop. Reads the state, asks the router, carries the test first rules, starts the reviewer at review, and reports. Asked only where things stand, it explains the router's answer without acting. See TD-48. |
| `/doghouse` | Skill, the setup command | Setup and care. Runs `doctor`, says what is installed, helps set up gates and memory, and guides update and removal. It shows every change before making it, and the CLI never overwrites without asking. Approvals stay in the terminal. See TD-48. |
| `/chew` | Skill | Idea or existing PRD to stories with testable criteria. |
| `/dig` | Skill | Root cause first. One fix attempt, then block. |
| `/stay` | Skill | Writes the handoff note before a clear. Promotes learnings. |
| Run mode | Attribute of every workflow skill | `hitl` (human in the loop, the default) or `unattended`. Given at invocation, else taken from config. Unattended never passes a human gate. See TD-34. |
| Reviewer, `watchdog` | Subagent | Read only tools, fresh context. Independent read of the diff against the criteria. Findings by severity. |
| `/watchdog` | Skill | A review whenever a person asks: of a story, or of their own changes. Starts the `watchdog` reviewer and shows its findings. Records them through the CLI only for the started story. See TD-49. |
| Session start digest | Hook | Injects `status --brief`. |
| Guard | Hook, before tool use | Protected paths, approval list. Fails open. |
| Stop gate | Hook | Active only while a loop is armed. |
| Approval rules | Native permission rules | Ask and deny lists rendered from the policy. |
| Standing authorisation: commit | Policy setting | Lets an unattended run commit on a branch that is not the default branch. Off by default. |
| Unattended preconditions and run record | CLI and policy | Clean tree, one loop per tree, intact hooks, the capabilities the mode needs. A commit holds only verified content. Each run leaves a record. See TD-35. |
| Capability table | Adapter | What the detected agent version supports. Unattended mode is refused when something it needs is missing. See TD-40. |

### Memory

| File | Owner | Purpose |
|---|---|---|
| `docs/memory/PROJECT.md` | Project (seeded once) | What this is, stack, commands, conventions, current focus. 100 lines or less. |
| `docs/memory/DECISIONS.md` | Project, append only | Decisions with date and reason. |
| `docs/memory/LEARNINGS.md` | Project | Gotchas promoted from handoffs. Pruned. |
| `.doggo-stack/local/HANDOFF.md` | Local, temporary | Only what the disk does not say. Read once, then deleted. |

### Quality bar for DOGGO Stack itself

- All CLI code built test first with the Node built in test runner.
- Fixture repos for every install path: empty, Node with existing agent setup, non Node, a mobile app project, dirty tree, path collisions, an existing `.gitignore`, DOGGO Stack already installed, and files the user has edited.
- `init`, `update` and `uninstall` are interrupted after every write step in tests, and must recover.
- Four headless smoke scenarios that run Claude Code against a fixture and assert on the resulting files. One of them checks that an unattended run stops at a human gate.
- CI on macOS and Linux, Node 22 and 24. A Windows job reports without failing the build.

## Should have (v0.2 to v0.3)

| Capability | Why not in v0.1 |
|---|---|
| Definition track skills: discovery, PRD, architecture, scope. Discovery to PRD is planned as `sniff` (TD-48). | Content, not mechanism. Needs its own evaluation. `/chew` covers the minimum. |
| "Driven" criteria with captured evidence files | Needed for apps where tests cannot prove behaviour. Adds an evidence store. Until then a manual criterion can carry evidence the agent gathered (TD-27). |
| Path mapped gates, cheapest first | Matters for large repos and monorepos. An ordered list is enough to start. |
| `gate --ci` and a GitHub Actions recipe | The only tamper proof layer. Wanted soon, but v0.1 must work without CI. |
| Draft PR flow through `gh` with the verification table in the body | Depends on the above. |
| `doctor --budget`: context footprint report | Budgets are enforced in our CI first. |
| Warnings for skip markers and loosened assertions in a diff | Heuristic and per language. The reviewer covers it meanwhile. Deleted or changed existing tests are already caught in v0.1 (TD-37). |
| More kinds of standing authorisation (push a story branch, open a draft PR) | v0.1 has the one that unattended mode needs: commit. |
| Windows as a supported platform | Hooks are written OS neutral from the start (TD-23). Full support needs its own fixtures and testing. |
| One output style setting | Nice, not core. |

## Could have

| Capability | Note |
|---|---|
| Codex adapter | The natural second agent. The reference loop already keeps Codex parity by hand. |
| Claude Code plugin channel | A second way to install, for people who prefer plugins. |
| Integration descriptors for RTK and Serena, with detection in `doctor` | Optional, never installed by default. |
| Parallel lanes in worktrees with path ownership | Powerful in the reference loop, but tied to how that project is split. |
| Obsidian conveniences | The Markdown already opens as a vault. |
| Story sync with GitHub Issues | |

## Future releases

- Adapters for Cursor, OpenCode and Gemini CLI.
- CodeGraph and Headroom integrations.
- Team conventions for several developers on the same stories.
- A stakeholder progress report built from the story records.
- Metrics: cycle time, fix attempts, context footprint over time.
- Mutation testing spot checks on story tests.
- A dashboard that reads `status --json` and `next --json`. No server, database or hosted backend. The CLI and the files stay the authority, and the first version only reads, because approvals stay in a terminal (TD-48).

## Will not build

- Anything that calls a model, holds an API key or runs an agent.
- A hosted service, accounts or telemetry.
- A code index or search engine.
- A replacement for the project's test runner, linter, formatter or CI.
- Automatic merge, push to the default branch or force push.
- A dashboard in v0.1, or any dashboard that is hosted or that approves anything. A local one that reads is a future release.

## Size budget

A v0.1 that grows past this needs a decision, not drift.

| Item | Budget |
|---|---|
| CLI commands | about 10 |
| Skills | 6 |
| Subagents | 1 |
| Hooks | 3 |
| Runtime dependencies in the published package | 0 |
| Libraries bundled at build time | 2 or fewer (see TD-04) |
| Always loaded context | about 1,200 tokens |

## Cut lines

If the work runs long, cut in this order. Each cut keeps the core promise intact.

1. Our own stop gate hook, but only if the native `/goal` proves able to carry unattended runs. Done cannot be faked either way.
2. Observed red becomes recorded, not required.
3. `LEARNINGS.md` and the separate `/stay` skill (fold the handoff into `/unleash`).
4. `update` becomes "uninstall, then init". Safe because the round trip is tested.
5. Reviewer subagent. Its verdict is advisory in any case.

Never cut: the manifest, its recovery and the round trip, gates run by the CLI, spec lock, terminal only approval, the limits of an unattended run, and both run modes, which the founder asked for. Unattended mode is built last, on a loop that already works. If it runs long, that goes to the founder (TD-41).

## Release criteria for v0.1.0

Each line is a test or a recorded run.

1. Every must have requirement in [PRD.md](PRD.md) has a passing automated test or a recorded smoke scenario.
2. `init` then `uninstall` leaves every fixture repo as it was.
3. A story cannot reach Done when: the gate was not run, the gate failed, the code changed after the gate, the criteria changed after approval, or a criterion has no resolution. One test per case.
4. `story approve` refuses to run without an interactive terminal.
5. The always loaded context is inside the budget, measured in CI.
6. DOGGO Stack has built at least three of its own stories through its own loop.
7. One story has been completed in a second, different project that is not a Node project.
8. A new user can follow the README from install to a first verified story without help. Checked once with a person who has not seen the project.
9. The package is published with provenance and has no install scripts.
10. No open question marked "blocks v0.1" remains in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).
11. An unattended run never passes a human gate. It stops at an unapproved story, at a manual sign off, and at a command on the approval list. One test per case.
12. A story cannot reach Done when an existing test was deleted or changed, or the gate settings were changed, until a person has confirmed it in a terminal. One test per case.
13. Committing verified work does not make its evidence stale. Any later change to a file that is not ignored does.
14. With the manifest deleted, `uninstall` still removes exactly what `init` created and nothing else.
15. An unattended run does not start on a dirty tree, ends at its limits, and commits only the content the gate verified.
