# DOGGO Stack: Architecture

| | |
|---|---|
| Status | Technical design decided by the CTO under delegated authority on 2026-12-10. The founder approved the v0.1 scope the same day and added unattended mode (TD-34). No code exists yet. Hardened the same day after an independent review (TD-35 to TD-41). |
| Date | 2026-12-10 |
| Related | [PRD.md](PRD.md), [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) |

Two sources ground this design. The first is the founder's existing hand built loop in a private project, called **the reference loop** here. It already has a deterministic router, path mapped gates with reports, a guard hook, blockers and context handoffs, all in about 4,000 lines of dependency free Node scripts with tests. The second is the Claude Code documentation as checked on 2026-12-10. Facts that could not be confirmed are marked, and each has a scheduled test in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).

## 1. Summary

DOGGO Stack is three things in a repo and one seam between them and the agent.

```
                    your repository
  ┌──────────────────────────────────────────────────────────────────┐
  │                                                                  │
  │  CONTENT  what the agent reads                                   │
  │    constitution · skills · reviewer subagent · hook entries      │
  │    (rendered into the agent's own folders by an adapter)         │
  │         │ tells the agent to call            ▲ reads             │
  │         ▼                                    │                   │
  │  CONTROL  what decides and records           │                   │
  │    .doggo-stack/bin/doggo-stack.mjs          │                   │
  │    init · update · uninstall · doctor        │                   │
  │    next · status · story · gate · hook       │                   │
  │         │ sole writer of                     │                   │
  │         ▼                                    │                   │
  │  STATE  what persists                        │                   │
  │    .doggo-stack/  config, manifest, local checkpoints, evidence  │
  │    docs/          stories, memory, decisions (visible Markdown)  │
  │                                                                  │
  └──────────────────────────────────────────────────────────────────┘
          ▲
          │  the AI coding agent (Claude Code first)
          │  the only part that calls a model
```

The agent does the thinking. The CLI decides what is next from files on disk and records what it observed. The state is plain files a person can read and git can diff. Nothing in DOGGO Stack calls a model.

## 2. Verdict on the five layers in the brief

The five layers are a good list of the kinds of things an agent platform lets you install. They are not an architecture, for three reasons.

1. **They are not layers.** Nothing depends on the layer below it. They are five content types side by side.
2. **They mirror one platform.** Instructions, skills, hooks, subagents and MCP are Claude Code's extension points. Building the product around them ties its shape to one vendor's current feature list, which works against the goal of supporting other agents.
3. **They leave out what makes this a product.** There is no place for the state that persists, the deterministic program that enforces anything, or the installer. Those three are where the real engineering is.

| In the brief | Verdict | Change |
|---|---|---|
| 1. Agent instructions | Keep, and split in two | DOGGO Stack's own workflow rules are small, ours, and replaceable on update. The project's rules (architecture, coding standards, security) belong to the project and are never rewritten. |
| 2. Skills | Keep, fewer | Five in v0.1, two of them the commands a person uses: `/unleash` and `/doghouse` (TD-48). Three items listed as skills are not skills (section 4). |
| 3. Hooks | Keep, fewer and humbler | Three in v0.1. Hooks give fast feedback and fail open. They are not where enforcement lives. |
| 4. Subagents | Cut to one | An independent reviewer. The other five roles are skills in the main thread. |
| 5. Integrations | Keep as optional descriptors | None in v0.1. |
| (missing) State | Add | Stories, evidence, memory, manifest. The contract every agent adapter shares. |
| (missing) Control | Add | The CLI: installer, router, gates, ledger. |
| (missing) Adapter seam | Add | One narrow interface that renders content and translates hook events for one agent. |

So the five layers survive as the **content taxonomy**. The architecture is three planes (content, control, state) and one seam (the adapter).

## 3. Design principles

| # | Principle | What it means in practice |
|---|---|---|
| A1 | Enforcement lives in the CLI and on disk. | Hooks are fast feedback and fail open. If every hook were removed, Done would still be impossible to fake through the CLI. This is the reference loop's pattern: a guard that fails open, and a hard check before merge. |
| A2 | Disk wins. | When the agent's recall and the files disagree, the files are right. Every tick starts by asking the router. |
| A3 | One writer per record. | Specs are written by people and agents. Status, evidence and the manifest are written only by the CLI. |
| A4 | The agent thinks, DOGGO Stack records. | No model calls, no API keys, no prompt chains in DOGGO Stack. |
| A5 | Pay for context only when it is used. | A tiny always loaded core. Everything else loads on demand or stays on disk. |
| A6 | Everything installed can be removed. | Every write is in the manifest with an owner. |
| A7 | Prefer the platform's own feature. | Native permissions before our guard. Native plan mode, checkpoints and goal features are used, not rebuilt. |
| A8 | Build for one agent, design the seam for two. | One concrete adapter. No plugin system until a second adapter needs it. |

## 4. Where each capability belongs

### Placement rules

| Put it in | When | Cost to remember |
|---|---|---|
| Constitution (always loaded) | It must hold in every turn and fits in one line. | Paid in every session, by every turn. |
| Skill | It is a procedure the agent follows when doing a kind of work. | Description always loaded. Body only when used. |
| Hook | It must happen whether or not the model remembers, and a program can decide it in milliseconds. | Runs on every matching event. Output enters context. |
| Subagent | The work needs a separate context: a large read whose detail should not stay in the main thread, or a judgement that must not share the author's assumptions. | A fresh context each time. More total tokens. Cannot ask the user questions. |
| CLI | It must be deterministic, auditable or impossible for the model to fake. | None in context beyond its short output. |
| Integration | An outside tool does it better and the user already wants that tool. | A compatibility burden against someone else's release schedule. |

### The brief's capabilities, placed

| Capability | Brief says | Recommended | Why |
|---|---|---|---|
| Project rules, conventions, standards, security policy | Instructions | Project owned rule files. DOGGO Stack seeds them once on request. | They are the project's, and they outlive any DOGGO Stack version. |
| Idea discovery, PRD, architecture planning | Skills | Skills, in v0.2 | Interactive work with the user. Correct as skills. Deferred as content. |
| MVP planning, user story generation | Skills | One skill, `/chew`, in v0.1 | The minimum needed to feed the loop. |
| TDD | Skill | Rules inside `/unleash`, plus "red observed" recorded by the CLI | A practice with a checkable signal. The check belongs in the CLI. |
| Debugging | Skill and subagent | Skill only, `/dig` | Debugging needs the context of what just changed. A fresh subagent has none of it. |
| Code review | Skill and subagent | Subagent, `watchdog`, started by `/unleash` | The one role where a separate context is the point. |
| **Progress tracking** | Skill | **CLI.** Derived from evidence. | Progress the model maintains is exactly where false completion comes from. |
| **Project memory** | Skill | **Files plus a digest hook plus the handoff skill, `/stay`** | Memory is a format and a habit, not a procedure. |
| **Token optimisation** | Skill | **A design property with budgets** | A skill that tells the model to be frugal costs tokens to load and cannot be checked. |
| Test execution | Hook | **CLI command `gate`**, run at defined points | Running the suite after every edit is slow and floods the context. |
| Formatting | Hook | Opt in, later, from the project's own formatter | Most projects already format on save or on commit. Not ours to own. |
| Progress updates | Hook | CLI writes them as a side effect of `gate` and `story` | Same reason as progress tracking. |
| Safety checks | Hook | Native permission rules first, guard hook second | The platform's own rules are more robust than our pattern matching. |
| **Session summaries** | Hook | **The handoff skill, `/stay`**, while the context is still live | A hook is a program. It cannot summarise without calling a model, and DOGGO Stack does not call models. A hook can inject the digest at the next start. |
| Product Analyst, Software Architect | Subagents | Skills in the main thread | Their work is a conversation with the user. Subagents cannot ask the user questions. |
| Developer | Subagent | The main thread is the developer | Delegating it hides the work from the user. Useful later for parallel lanes only. |
| Test Engineer | Subagent | Part of the reviewer in v0.1 | One independent pass is enough to start. |
| Debugging Specialist | Subagent | Skill | See debugging above. |
| Code Reviewer | Subagent | Subagent | Keep. |
| Codebase Explorer, codebase analyzer | Subagent and skill | The agent's built in exploration agent | Every target agent ships one. Ours would duplicate it (TD-42). |
| Security Reviewer, security auditor | Subagent and skill | A security lens for the reviewer, v0.3 | A second fresh context should prove its value first. Until then the project's security tools run as gates (TD-42). |
| Stack advisor | Skill | A section of the architecture skill, v0.2 | Used once per project. Not worth an always loaded description (TD-42). |
| Release manager | Skill | One release skill in v0.2, beside the pull request flow | It rests on the same `gh` integration (TD-42). |

## 5. Workflow

### Two tracks, not twelve steps

The brief lists a line: idea, discovery, PRD, MVP planning, architecture, user stories, implementation, TDD, testing, debugging, review, delivery. That list mixes phases with practices. TDD, testing and debugging are not steps that follow implementation. They are how implementation is done.

```
DEFINITION TRACK  (once per product or per large change, with the user)
  idea ─► discovery ─► PRD ─► scope ─► architecture ─► stories
                                                         │
                                                         ▼
DELIVERY TRACK  (once per story, the Goal Loop)
  approve ─► start ─► red ─► green ─► gate ─► verify ─► review ─► done
                       ▲                │
                       └── debug ◄──────┘   one fix attempt, then block
```

Rules that keep this from becoming a waterfall:

- **Enter anywhere.** Each phase needs certain artifacts, not certain earlier phases. An existing PRD is adopted. A bug fix is a story with no PRD at all.
- **v0.1 ships the delivery track** and one definition skill (`/chew`) that goes from an idea or an existing PRD straight to stories.
- **The definition track is content.** It adds no mechanism, so it can arrive in v0.2 without touching the engine.

### Story phases

| Phase | Who acts | Recorded by | Complete when |
|---|---|---|---|
| Draft | Agent with the user (`/chew`) | Story file | Criteria are testable and each has a kind: test or manual. |
| Approved | The developer, in a terminal | CLI: status line, spec hash | `doggo-stack story approve` ran interactively. |
| Start | CLI | Checkpoint | Baseline fingerprint recorded. |
| Red | Agent writes tests | CLI observes the story's tests fail | `gate --red` saw a failure. Skipped for story types that are exempt. |
| Green | Agent implements | CLI observes the story's tests pass | |
| Gate | CLI | Evidence log, summary | Every configured check passed on the current fingerprint, or failed as it did in the baseline (TD-46). |
| Verify | Agent maps criteria with `story verify`, developer signs manual ones with `story signoff` | CLI: evidence of each, and the criterion table at Done | Every criterion is covered by a named passing test or signed off, and every protected change is confirmed (TD-47). |
| Review | Reviewer subagent (M3a), or `story review` by hand | CLI: review evidence, bound to the content | No open critical or high finding. |
| Done | CLI, with `story done` | Status line and record block in the story file | All of the above hold for the current content, each by the bindings that matter to it (TD-47 item 57). |
| Blocked (overlay) | Agent or CLI | Checkpoint: reason, what you should do | Cleared by a person with `story unblock`, in a terminal. |

### The router

`doggo-stack next` reads the story files, the local checkpoint and git, and returns one action with a reason, as text or JSON. It is a pure function of the files. The agent never works out "where are we" from the conversation. Skills call it at the start of every tick and after any compaction. The idea comes from the reference loop's router. Its rules and its cases are DOGGO Stack's own (TD-47 items 69 to 78).

Each action says who takes it. In unattended mode a person's action comes back as `wait`, naming what the person must do. While a loop is armed, its mode and its goal are the default, and a run that has ended or reached a limit gives `stop` before anything else (TD-47 items 79 to 88).

| Who | Actions |
|---|---|
| The agent | `recover`, `fix-story`, `plan`, `add-gates`, `start`, `red`, `build`, `gate`, `fix`, `verify`, `review`, `done`, `finished`, `stop` |
| A person | `repair`, `approve-gates`, `approve`, `unblock`, `signoff`, `wait` |

For a started story, the action is the first thing that stands between it and Done, as `story done` judges it, in the order red, gate, verify, review, sign off. So `next` says `done` exactly when `story done` would close the story.

`doggo-stack status` shows the board: every story with its phase, what blocks it and what needs a person, and progress for each feature and for the project, by points only when every story in scope has them. `status --brief` is the session digest, within 300 tokens, and `status --json` the board in the versioned shape a dashboard reads. Like `next`, it only reads, and keeps nothing (TD-47 items 89 to 94).

## 6. The Goal Loop

**Definition used here.** The goal is a story's approved acceptance criteria. The loop is: ask the router, do the one action it names, let the CLI record the result, ask again. It ends in one of four ways.

| Exit | Meaning | What the developer sees |
|---|---|---|
| Done | Criteria met, with evidence on the current code. | Story marked Done by the CLI. |
| Blocked | A failure survived its fix attempt, or a question changes what gets built. | Reason, what to do, tree untouched. |
| Waiting | Something outside the session must finish (CI, a human review). | What it waits on. |
| Budget | The context is large, was compacted, or one whole story is finished. | A handoff note and a one line resume prompt. |

This definition is taken from how the reference loop works. Its technical shape is decided in TD-26. The founder is asked to confirm that it is what the brief meant (OQ-08).

**It is a protocol, not an engine.** Three small parts make it:

1. The router (`next`) decides.
2. The `/unleash` skill tells the agent how to carry out each action, and hands some to the skills made for them: `/chew` to plan, `/dig` after a failed gate, `/stay` at the context budget, and the `watchdog` reviewer at review.
3. An optional stop gate keeps the agent going while the loop is armed.

**Limits.** One fix attempt per failed gate by default, then block. This is the reference loop's rule and it is configurable. Never delete, skip or loosen a test to pass. If the same failure appears twice with no recorded progress between, the loop blocks. While a loop is armed, the CLI also counts the time since it was armed, the stories Done in the run, the gate runs on the story and the files it changed. Each command that does a story's work checks them first, and `next` says `stop` once one is reached. The counts belong to the run, kept in `loop.json`, so a story a person has unblocked starts fresh in the next run (TD-47 items 79 to 88).

**The stop gate.** A Stop hook that is silent unless a loop is armed (`story start --loop`). When armed, it asks the router. If an action remains that the agent can do, it blocks the stop and gives that action as the reason. `stop` and `finished` let the session end. It never traps anyone: an interrupt does not fire Stop hooks, `doggo-stack loop pause` disarms it, and the platform itself ends the turn after eight consecutive hook continuations with no tool call.

**Relation to the native `/goal`.** Claude Code has a `/goal` command that keeps working until a condition is met. A small model judges the condition from the transcript and cannot run tools. That makes it a good partner and a poor substitute: it needs a trustworthy statement in the transcript to judge. The pairing is `/goal` with a condition such as "the last `doggo-stack next` output says DONE or BLOCKED". v0.1 uses its own stop gate because it decides from disk without a model. Whether to drop it in favour of the native feature is a decision point at the end of M3a.

**Modes.** Run mode is an attribute of every workflow skill, with two values. The founder asked for both in v0.1. The full design is TD-34.

| | Human in the loop (default) | Unattended |
|---|---|---|
| Between phases | Shows the next step and why, and asks | Proceeds |
| A choice with a recommended option | Asks | Takes it and logs it as a loop assumption in the story |
| A choice that changes what gets built, with no recommendation | Asks | Blocks, with the question as the reason |
| A command that needs approval | The platform asks | Denied, and the loop blocks, unless a standing authorisation covers it |
| Story approval and manual sign off | Terminal only | Terminal only. The run stops and reports Waiting |

The mode is given at invocation, for example `/unleash S-003 unattended`, and falls back to the project default. The CLI records it in the armed loop, so the hooks and the router know it. An unattended run can be started in a session, headless, or with the platform's own loop and schedule features. DOGGO Stack does not schedule anything itself.

**Limits of an unattended run.** A run starts only from a known state: an approved story whose approval still matches, a clean working tree, no other armed loop, DOGGO Stack's hooks intact, and an agent version with the capabilities the mode needs. The CLI counts the limits itself: stories per run, fix attempts, wall clock time, gate runs and changed files. A command that needs approval must be refused by something outside the model. An unattended commit holds only the content the gate verified. Every run leaves a record. See TD-35.

**A goal can be a group of stories.** The loop's goal is one story by default. It can also be one feature, named in the stories' `feature` field. The router then works through that feature's eligible stories in dependency order, and each is verified and closed on its own evidence. `status` shows progress per feature and for the project. See TD-43.

## 7. Trust model: how false completion is prevented

No single mechanism does this. Each layer closes a different way of being wrong.

| # | Layer | Closes | Kind |
|---|---|---|---|
| T1 | Done is written only by the CLI. | "I updated the status." | Structural |
| T2 | The CLI runs the checks itself and records exit codes. | "Tests pass", when they were not run or did not pass. | Observed |
| T3 | Evidence carries a fingerprint: a hash of the working tree's content, bound to the gate settings and the locked spec (TD-36). | Passing checks from before the last edit, or from different checks. | Observed |
| T4 | Spec lock: criteria and their kinds are hashed at approval. | Moving the goalposts to fit the code. | Structural |
| T5 | Red observed before green. | Tests written after the fact that cannot fail. | Observed |
| T6 | Every criterion maps to a named test or a human sign off. | Green suite, missing behaviour. | Structural |
| T7 | Gate settings are approved by hash, from a terminal. Evidence under settings that are not approved does not count (TD-37). | Replacing the test command with one that always passes. | Structural |
| T8 | Baseline of known failures. A story may not add any. | Hiding a new failure among old ones. | Observed |
| T9 | Approve, sign off and unblock need an interactive terminal. | The agent approving its own work, or clearing a block meant for a person. | Structural |
| T10 | Independent reviewer with a fresh context. | Weak tests, criteria met in letter only. | Judgement, advisory |
| T11 | CI runs the gates again (v0.2). | Anything forged locally. | Ground truth |
| T12 | Changes to existing tests, the agent's settings and CI files are listed at Done and need a person's confirmation (TD-37). | Weakening the check instead of fixing the code. | Structural, with a human |

**Unattended mode relaxes none of this.** It removes the prompts between steps. It does not remove a gate. T9 in particular still holds: an unattended run cannot approve a story, sign off a manual criterion or unblock a story, so it stops there.

**What Done claims.** A person approved these criteria. Every criterion has evidence of its declared kind: automated (a check the CLI ran), runtime (the running app driven by a tool, v0.2) or human (a sign off in a terminal). The project's checks passed on exactly this content, with approved settings. Nothing protected was changed without a person seeing it. Done does not claim that the software is correct, and DOGGO Stack's output never says so. See TD-38.

**What this does not do.** An agent with a shell can, in principle, write any local file. T1 to T9 and T12 stop a careless or overconfident agent, which is the real problem day to day. They are guardrails, not a security boundary. The ground truth is CI and a human reading the pull request. DOGGO Stack's own output must say this plainly and never print a success it did not observe.

**The guard hook's role.** It blocks direct edits to evidence and the rest of the local state, the manifest, the runtime and the CLI owned parts of story files, and it names the right command in the refusal. It is fast feedback. If it fails or is absent, the CLI still catches the mismatch through hashes.

## 8. State and memory

### Layout in a user's project

```
.doggo-stack/                  machine owned
  config.json                  committed   gates, paths, policy, loop limits
  approvals.json               committed   the approved gate settings, written only by the CLI
  manifest.json                committed   every file DOGGO Stack wrote: owner class, hash, version
  bin/doggo-stack.mjs          committed   the pinned runtime that hooks and skills call
  local/                       ignored by git
    checkpoints/S-003.json     the start (fingerprint, every file's hash), phase, blocker
    evidence/S-003/            the latest evidence of each kind, and gate logs
    evidence/project/          evidence about the whole project, such as the baseline
    fingerprint.json           each file's hash and times, so that only what changed is read again
    loop.json                  the armed loop: mode, goal, what its run has counted, why it ended
    run.json                   the last run's record: its end and why, limits used, assumptions, denials
    armed-by.json              the session that last armed a loop, written by the guard
    refused.jsonl              the guard's denials while a loop is armed, one a line
    HANDOFF.md                 read once on resume, then deleted

docs/                          visible Markdown (folder is configurable)
  stories/S-003-reset-password.md
  memory/PROJECT.md
  memory/DECISIONS.md
  memory/LEARNINGS.md
  PRD.md, ARCHITECTURE.md      project owned, adopted if they already exist
```

The visible folder is the workspace. It is `docs`, or `docs/doggo-stack` when `docs/stories` or `docs/memory` already holds files of the project's own, and `init` says which (TD-24, TD-47). The config can name another.

Two choices here are deliberate.

**Machine files in a dot folder, human Markdown in a visible one.** Markdown tools, Obsidian included, do not show dot folders. Keeping stories and memory in a visible folder means they open as a vault with no integration work. That is most of what "optional Obsidian support" needs.

**In flight state is local. The durable record is small and committed.** The reference loop keeps its state out of git, and its state folder holds over 300 files including screenshots. Committing that would bury every diff. So checkpoints and logs stay local, and when a story reaches Done the CLI writes a compact record (gate table, result per criterion, fingerprint, date) into the story file. That one file is committed with the story's last change. The pull request and CI carry the same table to everyone else.

### A story file

```markdown
---
id: S-003
title: Reset password by email
feature: auth
type: feature
after: [S-001]
tests: [tests/reset-password.test.ts]
status: Approved
approval: { spec: "sha256:9f2c41d0…", gates: "sha256:5ab1e7c3…", date: "2026-12-10" }
---

## Story
As a registered user I want to reset my password by email so that I can get back in.

## Acceptance criteria
| ID   | Criterion                                 | Verified by |
|------|-------------------------------------------|-------------|
| AC-1 | A reset email is sent for a known address | test        |
| AC-2 | The link expires after one hour           | test        |
| AC-3 | The email reads well on a phone           | manual      |

## Notes

<!-- doggo-stack:record:start -->
<!-- written by the CLI at Done. Do not edit. -->
<!-- doggo-stack:record:end -->
```

The `status` and `approval` fields and the record block are written only by the CLI. Everything else belongs to the author. The format is decided in TD-25, and the approval field in TD-36 and TD-47. The hashes are shortened here. The `gates` hash must be one a person approved, as recorded in `.doggo-stack/approvals.json` (TD-46). `feature` and `points` are optional (TD-43).

### Memory tiers

| Tier | What | Loaded | Size |
|---|---|---|---|
| 0 | Constitution | Every session | 400 tokens |
| 1 | Session digest from `status --brief`: active story, phase, last gate result, next action, blockers | Session start, by a hook | 300 tokens |
| 2 | The active story file, `PROJECT.md`, relevant decisions | When a skill needs them | Read by section |
| 3 | Evidence logs, old handoffs, finished stories | Never by default | On disk |

**Handoff.** Before a clear, `/stay` writes only what the disk does not already say: the step in progress, what was learned, and the first thing to do. It points to files and does not copy them. On resume it is read once and deleted, so a later session never reads it twice. Lasting lessons are promoted into `LEARNINGS.md`.

**When to clear.** The loop suggests a clear at a soft limit of about 100,000 tokens, after any compaction, or after one whole story. All three rules come from the reference loop, where long sessions were found to be where mistakes start.

**Relation to the platform's own memory.** Claude Code's auto memory is stored per machine under the user's home folder and is not committed. DOGGO Stack memory is in the repo, shared through git, and readable by any agent. They do not conflict. DOGGO Stack does not write to the platform's memory.

## 9. Token economy

Token cost is controlled by design and checked by tests. There is no "token optimisation" skill.

| Item | When it is in context | Budget |
|---|---|---|
| Constitution | Always | 400 tokens |
| Six skill descriptions | Always | 450 tokens in total |
| Reviewer description | Always | 50 tokens |
| Session digest | Session start | 300 tokens |
| **Fixed overhead** | | **about 1,200 tokens** |
| One skill body | When invoked | 1,500 tokens, deeper reference in separate files |
| Gate summary | Per gate run | 300 tokens, full log on disk |
| A hook message | Per event | 100 tokens |

Techniques, in order of effect:

1. **Short command output.** Gate results reach the agent as counts and first failing lines. Test output is usually the largest single consumer of context.
2. **Route from disk.** One `next` call replaces re-reading plans and scrolling for "where were we".
3. **Fresh context per story.** Clear between stories with a handoff, instead of relying on compaction.
4. **Narrow briefs to subagents.** The reviewer gets the diff and the criteria, not the whole spec.
5. **No repetition across skills.** Shared rules live once in the constitution. In the reference loop an identical output style block is repeated in every skill, and descriptions run to several hundred characters. Both are cheap to fix.
6. **No integrations by default.** Each added tool brings its own instructions and schemas.

Measuring live token use across a session is out of scope for v0.1. The budgets above are static and measurable in CI.

## 10. Safety and approvals

Three levels, strongest first.

1. **Native permission rules.** The policy in `config.json` is rendered into the agent's own ask and deny rules. Deny beats ask beats allow on the platform.
2. **Guard hook.** Catches what prefix patterns miss. The platform documentation is explicit that prefix matching is not a security boundary (`git -C . push` is not matched by a rule for `git push`), so the guard parses the command instead of matching its start.
3. **Sandbox.** For real isolation, DOGGO Stack recommends the platform's sandbox and does not build its own.

Default policy:

| Class | Default | Examples |
|---|---|---|
| Never | Deny | Merge a pull request. Force push. Push to the default branch. Edit DOGGO Stack evidence, manifest or runtime. |
| Approval | Ask | Recursive delete. `git reset --hard`, `git clean`. Delete a branch. Publish a package. Deploy. Infrastructure apply or destroy. Database drop or reset. Edit `.doggo-stack/config.json`. Edit CI configuration. Edit the agent's settings files. Add or change a dependency. |
| Standing authorisation | Allow, declared per project | v0.1 has one: commit on a branch that is not the default branch. It is what lets an unattended run save its work. Off by default. |

The policy names its rules in `.doggo-stack/config.json`, under `policy.never` and `policy.approval`, and `init` writes the defaults out there. DOGGO Stack's own records are denied whatever the policy says (TD-50 items 34 to 43).

In unattended mode nobody can answer a prompt. A command in the approval class is therefore denied, and the loop blocks with the reason (TD-34). The refusal must come from something outside the model, such as native deny rules. The mechanism is confirmed by test in M3b (TD-35).

DOGGO Stack's own destructive operations follow the same rule: `uninstall --purge` and any overwrite ask first, and show what will be affected.

## 11. Install, update, uninstall

### Ownership classes

Every file DOGGO Stack touches has exactly one class, recorded in the manifest with a content hash.

| Class | Meaning | On update | On uninstall |
|---|---|---|---|
| Managed | DOGGO Stack owns it. Skills, the reviewer, the constitution, the runtime. | Replaced if the hash on disk matches the manifest. If the user edited it: kept, reported, and the new version's copy is put in `.doggo-stack/local/update/` to compare. | Deleted if unmodified. If modified: kept and reported. |
| Seeded | Created once from a template, then the project's. Config, memory files. | Never touched, and not made again once deleted. | Deleted if unchanged since it was written, so the round trip leaves the project as it was. If changed: kept, and deleted only with `--purge` and a second confirmation. |
| Merged | The user's file, to which DOGGO Stack adds recorded entries. `settings.json`, `.gitignore`. | Only the recorded entries change. | Only the recorded entries are removed. |

DOGGO Stack's own records that change after the install, such as `.doggo-stack/approvals.json`, are not in the manifest. Only the CLI writes them, and uninstall removes them (TD-47).

Stories and other project data are not DOGGO Stack files at all. They are never deleted without `--purge`.

### What v0.1 writes for Claude Code

| Path | Class | Content |
|---|---|---|
| `.claude/rules/doggo-stack.md` | Managed | Constitution. Rule files load automatically, so `CLAUDE.md` is not edited. |
| `.claude/skills/unleash/`, `doghouse/`, `chew/`, `dig/`, `stay/`, `watchdog/` | Managed | Six skills. |
| `.claude/agents/watchdog.md` | Managed | The reviewer. |
| `.claude/settings.json` | Merged | Three hook entries. Ask and deny rules from the policy. |
| `.doggo-stack/bin/doggo-stack.mjs`, `.doggo-stack/manifest.json` | Managed | Runtime and manifest. |
| `.doggo-stack/config.json` | Seeded | Project config. |
| `docs/memory/*.md` | Seeded | Memory files. |
| `.gitignore` | Merged | One marked block for `.doggo-stack/local/`. |

`CLAUDE.md` and `AGENTS.md` are not created, edited or read for writing. Skill and subagent names carry no prefix. They are words a project is unlikely to use for its own skills, and a name the project already uses stops the install with a report, as any collision does (TD-48).

### The install pipeline

```
detect ─► plan ─► show ─► confirm ─► apply (journal, atomic) ─► write manifest last ─► doctor
```

- **Detect** reads only. **Plan** is a list of create, merge and skip operations. **Show** prints it. Nothing is written before **confirm**.
- **Apply** writes each file to a temporary name and renames it. A journal allows rollback if the run is interrupted.
- The manifest is written last, so an incomplete install is never recorded as complete.
- A clean working tree is recommended, so the whole install is one reviewable commit and git is the final undo.

`update` goes the same way, with the copy that `npx doggo-stack@latest` fetched. The pinned runtime holds only its own version, so it says what to run and changes nothing.

### Recovery

The manifest is the single record of what DOGGO Stack installed. The design therefore says what happens when an operation is cut short or the manifest is lost (TD-39).

- **Recover first.** Every command looks for an unfinished journal before anything else, and completes or rolls back that operation.
- **Merged entries identify themselves.** A hook entry is recognised by the runtime path in its command, and the `.gitignore` lines by a marker comment. The manifest also keeps the exact text added.
- **Only what still matches is removed.** An entry or a file the user has changed is left in place and reported.
- **A lost manifest is rebuilt.** The runtime carries an index of the files its version ships. `doctor --repair` rebuilds the manifest from it. A file at a DOGGO Stack path whose content is not ours is treated as the user's.
- **Guards.** A schema version check, one install operation at a time, none while a loop is armed, and hashes that ignore line ending style.

### Why a vendored runtime

Hooks run on every session start and before many tool calls. Calling `npx doggo-stack` each time is slow, needs the network on a cold cache, and lets teammates run different versions. Adding a dev dependency only works in Node projects. So `init` copies one readable JavaScript file into `.doggo-stack/bin/`, pinned to the installed version, and everything calls `node .doggo-stack/bin/doggo-stack.mjs`. This is the Gradle wrapper and Yarn release model. `npx doggo-stack <command>` hands over to the local runtime when it is the one on record in the manifest, for every command but `init` and `update`, which are about the copy that was started, and `hook`, which only the agent calls. The pinned runtime itself never hands over, wherever it is started. A runtime that is missing or was changed is not run, and the command points to `doctor`. See TD-06.

### Why files, not a plugin

Claude Code plugins can carry skills, agents, hooks and a `bin` folder, and the platform handles their update and removal. That is attractive. Three facts decide against it for v0.1: a plugin enabled in a committed settings file must still be installed once per clone by each collaborator, the mechanism is specific to one agent, and plugin content is not visible or reviewable in the repo. Files tracked by a manifest work the same way for every agent and arrive with `git pull`. A plugin channel stays open as a later addition. See TD-05.

## 12. Existing projects

The rule is: add beside, never restructure.

| Concern | Approach |
|---|---|
| Existing agent setup | Left alone. DOGGO Stack adds namespaced files next to it. Existing hooks in `settings.json` are preserved and ours are appended. |
| Existing `CLAUDE.md` or `AGENTS.md` | Not edited. Note: Claude Code reads `AGENTS.md` on its own only when no `CLAUDE.md` exists. |
| Existing docs | An existing PRD, architecture doc or stories folder is adopted by path in config, not copied or regenerated. |
| Commands | Detected from the project (package scripts, Makefile targets, common test runners) and confirmed by the user. Nothing is assumed. |
| Checks that already fail | A baseline records them. Stories may not add failures. Fixing old ones is separate work. |
| No tests at all | The loop still works: each story adds its own tests. `doctor` says plainly that there is no regression gate yet. |
| Not a Node project | Fine. Node is needed only to run the vendored runtime. |
| Adoption level | The loop for one story is useful on its own. A PRD is not required. |
| Codebase knowledge | `PROJECT.md` is drafted once from the code with the platform's built in exploration agent, then reviewed by a person. |
| Monorepos | v0.1 treats the repo as one project with one gate list. Path mapped gates follow in v0.3 (TD-32). |

## 13. Adapters and portability

Core logic (manifest, stories, gates, router, loop) knows nothing about any agent. One interface separates it from Claude Code.

```ts
interface AgentAdapter {
  id: string;
  capabilities: { skills: boolean; subagents: boolean; preToolHook: boolean; stopHook: boolean };
  detect(root: string): Detection;                       // is this agent used here, which version
  plan(bundle: ContentBundle, ctx: Context): FileOp[];   // files to create or merge, with owner class
  hook(event: string, payload: unknown, core: Core): HookReply;  // translate the agent's hook protocol
}
```

This is a design sketch, not code to keep. It is built as one concrete module in v0.1 and only becomes a real abstraction when the second adapter is written.

The shape may change. The contract does not (TD-40):

- An adapter detects its agent and version, reports capabilities, renders the content bundle into a plan of file operations, and translates hook calls to and from neutral events (`session.start`, `tool.before`, `turn.stop`).
- An adapter never writes, records or removes a file. Core applies the plan, records it in the manifest with the adapter's id, and reverses it.
- Core imports no adapter. A test enforces this.
- Each adapter holds a small table of capabilities, with the lowest agent version known to have each. `doctor` reports it. Unattended mode is refused when a capability it needs is missing. Human in the loop mode degrades with a warning.

**Why portability is cheaper than it looks.** Two open formats already cross agents: `AGENTS.md` for instructions and `SKILL.md` for skills. Skills written to the standard need little change. What differs between agents is hooks and subagents, and principle A1 means DOGGO Stack does not depend on either for correctness. An agent with no stop hook loses the automatic "keep going" and nothing else.

| Capability | If the agent lacks it | What still holds |
|---|---|---|
| Skills | Render the procedures as plain instruction files. | Everything. |
| Hook before tool use | No fast feedback on protected paths. | The CLI detects tampering by hash. |
| Stop hook | The loop continues only as far as the skill carries it. | Done still cannot be faked. |
| Subagents | Review runs in the main thread or as a separate session. | Everything, with a less independent review. |
| Session start hook | The skill runs `status --brief` as its first step. | Everything. |

### 13.1 Agent support snapshot

The support matrix for Codex, Cursor, OpenCode and Gemini CLI is in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md#td-17), so there is one copy to maintain. It is a snapshot to be checked again when each adapter is built. Three findings shape the design:

- `.agents/skills/` is the shared skills folder. All four other agents read it. Claude Code is the exception.
- Codex, Cursor and Gemini CLI each have a hook before tool use that can block and a turn end hook that can force a continue. OpenCode has the first through plugins and no documented stop hook.
- Two of the four are in flux (a rename and a replacement were reported in the last six months). That supports building one adapter now and deferring the rest.

## 14. Integrations

An integration is a descriptor, not code that runs all the time.

```
id · what it provides · how to detect it · tested version range · what enabling writes · conflicts with
```

- Nothing is installed or enabled by default. `doctor` reports what it finds.
- Enabling one writes recorded, removable entries through the same manifest.
- Skills do not mention integrations. When one is enabled, a short rule file for it is added. Users without it pay no tokens for it.
- Tools that overlap are declared as conflicts. Two tools that both rewrite command output or compress context should not be stacked without thought.

None ship in v0.1. The candidates and what is known about each are in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md#td-16). Two findings matter now, before any are built:

- **RTK attaches at the same hook point as our guard.** It rewrites shell commands in a hook before tool use, and there are reports of that rewrite being lost when several hooks match one call. The guard is designed for this and a test is scheduled (TD-33).
- **Some candidates edit files DOGGO Stack deliberately leaves alone**, such as `CLAUDE.md`, or sit between the agent and the model provider. Descriptors must say so, and enabling one is always the user's explicit choice.

## 15. DOGGO Stack's own codebase

One package. No monorepo. See TD-03.

```
doggo-stack/
  package.json            name, bin, type: module, engines >= 22, files: [dist, content]
  src/
    cli/                  argument parsing, prompts, output, one file per command
    core/                 no knowledge of any agent
      manifest.ts         ownership classes, hashing, plan, apply, rollback
      fsx.ts              atomic writes, journal
      detect.ts           project detection
      config.ts           schema, load, validate, migrate
      stories.ts          story parsing, spec hash
      ledger.ts           the story files in the workspace
      fingerprint.ts      the content hash of the working tree, with its cache
      evidence.ts         evidence and checkpoints in the local state
      gates.ts            run checks, summarise, baseline
      router.ts           next action from disk
      loop.ts             armed loop, limits, stall detection
      policy.ts           approval classes, protected paths
    adapters/
      claude-code/        render content, merge settings, hook protocol
  content/                canonical Markdown: constitution, skills, reviewer, templates
  test/
    unit/                 pure core
    e2e/                  CLI against fixture repos in temp folders
    fixtures/
  scenarios/              headless agent runs with assertions on files
  docs/
```

| Choice | Decision |
|---|---|
| Language | TypeScript, strict, ES modules |
| Runtime | Node 22 or later |
| Build | Bundle to one readable file. Nothing minified. |
| Runtime dependencies | None in the published package |
| Bundled libraries | At most two: a YAML parser for story front matter, a format preserving JSON editor for `settings.json` |
| Tests | Node's built in test runner |
| Lint and format | One tool |
| CLI parsing and prompts | Node built ins |

### Testing strategy

| Level | What | When it runs |
|---|---|---|
| Unit | Core modules as pure functions: router table, spec hash, fingerprint, manifest planning. | Every change. |
| End to end | The real CLI in temporary git repos built from fixtures. Round trips, collisions, crash recovery. | Every change. |
| Scenario | Claude Code run headless against a fixture, with assertions on the files it leaves. Hooks are under test here, so these runs must not use the bare mode that skips hooks. | Before a release. They spend real tokens, so there are few. |
| Budget | Token counts of the always loaded content. | Every change. |

Everything in the first two levels is built test first. Content (skills) cannot be unit tested. It is checked by scenarios and by use, which is why M4 exists.

## 16. Security notes

- **Hooks run code from the repo.** A change to `.doggo-stack/bin/doggo-stack.mjs` in a pull request deserves the same care as a change to a build script. `doctor` checks its hash against the manifest and can compare it with the published package. The manifest is in the repo too, so a change to both passes that check, and `npx doggo-stack <command>`, `doctor` included, then runs the changed runtime: review a change to either file before running anything in a repo you do not trust.
- **Supply chain.** No runtime dependencies, no install scripts, published with provenance. The bundled libraries are pinned and few.
- **No network, no secrets.** The runtime never opens a connection and never reads credentials.
- **Command patterns are heuristics.** See section 10. The sandbox is the boundary.

## 17. Known limits

1. Local evidence deters a careless agent, not a determined one. CI is the ground truth.
2. Passing tests can still be weak tests. The reviewer and the red observation reduce this. They do not remove it.
3. Whether a guard hook still runs when the session is in the bypass permission mode could not be confirmed from the documentation. The design does not depend on it, and a test is scheduled (TD-33).
4. Subagents cannot ask the user questions, so every interactive phase stays in the main thread.
5. Hook and skill formats change. One adapter module absorbs this, and `doctor` warns outside the tested version range.
6. Node is required on every machine that runs the hooks.
7. Skill quality is found by use. Scenarios catch breakage, not mediocrity.
8. The fingerprint covers files that are tracked or not ignored. Ignored files, the installed toolchain and the network are outside it, so the same content can behave differently on another machine (TD-36). Inside a repository nested in the project, a submodule included, changes are not seen (TD-47).
9. The limits of an unattended run take effect at the next CLI call or hook, not in the middle of a long command. Headless runs should also set the platform's own cap (TD-35).
10. Evidence shows that checks passed. It does not show that the application is right. How much of a story rests on automated checks alone is shown at approval (TD-38).
