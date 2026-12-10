# CKForge: Independent Review of the Phase 1 Plan

You are an independent senior reviewer. I am the founder of CKForge. I have a plan for the product, written by my AI technical partner, who acts as CTO and has my authority to make technical decisions. I want a second opinion before any code is written.

You are not the decision maker, and I am not asking you to rewrite the plan. Your job is to find what is wrong, weak, risky or missing in it, and to say so with reasons. I will take your review back to the CTO, who will answer each point and change the plan where you are right. Agreement without reasons is of no use to me. Neither is criticism without a proposed change.

Everything you need is in this message. Sections 1 to 12 are the CTO's summary of the plan as it stands on 2026-12-10. Section 13 says what I want reviewed. Section 14 says how to answer. The full planning documents are longer than this summary. If you need a part quoted in full, ask me for it in your answer.

---

## 1. What CKForge is

CKForge is an AI engineering workflow toolkit, distributed through npm and installed with `npx ckforge init`. It is not another AI coding assistant. It makes the coding agent a developer already uses more structured, disciplined and context aware.

In one sentence: CKForge makes the agent work like a disciplined engineer. It knows what is next, it remembers across sessions, and it cannot call work finished until the checks have been seen to pass.

It never calls a model. The agent does the thinking. CKForge supplies the process, the memory and the proof.

Claude Code is the first supported agent. The design should allow Codex, Cursor, OpenCode and Gemini CLI later, without building those adapters now.

## 2. Where the plan comes from

**The original brief** asked for five architectural layers (agent instructions, skills, hooks, subagents, integrations), a lifecycle of idea, discovery, PRD, MVP planning, architecture, user stories, implementation, TDD, testing, debugging, review and delivery, six subagent roles, and seven integrations (MCP, RTK, CodeGraph, Serena, Headroom, GitHub, optional Obsidian). It also set constraints: TypeScript and Node, lightweight, Markdown and local files for memory, TDD by default, a "Goal Loop" as a core capability, verified test results for story completion, approval for destructive operations, few dependencies, and no custom LLM execution engine. It asked the planner to challenge the proposed architecture and not accept it blindly.

**The reference loop.** The founder already runs a hand built version of this workflow in a private project. It has a deterministic router that works out every next step from files, gates chosen from the changed paths with a report, a guard hook that fails open, blockers, context handoffs, and one fix attempt before pausing. It is about 4,000 lines of dependency free Node scripts with built in tests, and it has taken dozens of features from spec to pull request. CKForge is planned as an extraction and generalisation of that loop. The private project is deliberately not named in CKForge's files.

**Research on 2026-12-10** covered Claude Code's current extension points, comparable toolkits, the named integrations and the other agents. Findings are in section 11. Some are marked unverified.

## 3. How the plan pushes back on the brief

| The brief | The plan | Reason |
|---|---|---|
| Five layers as the architecture | Three planes (content, control, state) and one adapter seam. The five layers become the content taxonomy. | The five are one platform's extension points. They leave out the state that persists, the deterministic program and the installer. |
| Twelve step lifecycle | Two tracks: definition (idea to stories, with the user) and delivery (one story through the loop). | TDD, testing and debugging are practices inside implementation, not steps after it. A bug fix should not need a PRD. |
| Six subagents | One: an independent, read only reviewer. | Subagents cannot ask the user questions and start without the session's context. Interactive and debugging roles do not work there. |
| Progress tracking as a skill | The CLI derives progress from evidence. | Progress the model maintains is where false completion comes from. |
| Project memory as a skill | Files, a session start digest and a handoff skill. | Memory is a format and a habit, not a procedure. |
| Token optimisation as a skill | Budgets enforced by tests. | Advice to the model about frugality costs tokens and cannot be checked. |
| Hooks for tests, formatting, progress, summaries | Three hooks: session digest, guard, stop gate. | Tests after every edit flood the context. The project's formatter already exists. A hook cannot summarise without calling a model. |
| Seven integrations | Optional descriptors. None in v0.1. | Each is a standing compatibility cost. The reference loop works with none. |
| Monorepo question | One package. | One maintainer, one release train. |
| Multi agent design | One adapter, built concretely. Portability through open formats. | An abstraction with one implementation is usually wrong. |

## 4. Proposed architecture

Three planes in the user's repo, and one seam to the agent.

- **Content** is what the agent reads: a small constitution, skills, the reviewer subagent, hook entries. An adapter renders it into the agent's own folders.
- **Control** is a deterministic CLI: `init`, `update`, `uninstall`, `doctor`, `next`, `status`, `story`, `gate`, `loop`, `hook`.
- **State** is plain files: machine files in `.ckforge/`, human Markdown in a visible `docs/` folder.

Principles:

1. Enforcement lives in the CLI and on disk. Hooks are fast feedback and fail open. If every hook were removed, Done would still be impossible to fake through the CLI.
2. Disk wins over the agent's memory. Every tick starts by asking the router.
3. One writer per record. Specs are written by people and agents. Status, evidence and the manifest are written only by the CLI.
4. The agent thinks, CKForge records. No model calls, no API keys.
5. Pay for context only when it is used.
6. Everything installed can be removed.
7. Prefer the platform's own feature where one exists.
8. Build for one agent, design the seam for two.

Placement rule for capabilities: the constitution holds what must be true in every turn; a skill is a procedure for a kind of work; a hook is for what must happen whether or not the model remembers; a subagent is for work that needs a separate context; the CLI is for anything that must be deterministic or impossible to fake.

## 5. Workflow and the Goal Loop

Story phases: Draft, Approved, Start, Red, Green, Gate, Verify, Review, Done, with Blocked as an overlay. Any phase can be entered from artifacts that already exist.

The router, `ckforge next`, is a pure function of the story files, a local checkpoint and git. It returns one action and the reason. The agent never works out progress from the conversation.

The Goal Loop as defined in this plan: the goal is one story's approved acceptance criteria. The loop is route from disk, do the one action, let the CLI record the result, route again. It ends as Done, Blocked, Waiting or Budget (context is large, was compacted, or one story is finished). It is a protocol made of the router, one skill and an optional stop gate. It is not an engine. Limits: one fix attempt per failed gate by default, then block. Never delete, skip or loosen a test to pass. The founder confirmed this definition on 2026-12-10 and asked for two run modes in v0.1: human in the loop, which is the default, and unattended. Mode is an attribute of every workflow skill (TD-34 in section 12). Unattended mode never passes a human gate: story approval and manual sign off stay terminal only, and a command that needs approval is denied and blocks the loop.

The stop gate is a Stop hook that is silent unless a loop is armed. Claude Code also has a native `/goal` command, where a small model judges a condition from the transcript and cannot run tools. v0.1 plans its own gate because it decides from disk. Whether to rely on the native feature instead is a decision at the end of milestone M3.

## 6. How false completion is prevented

1. Done is written only by the CLI.
2. The CLI runs the checks itself and records exit codes.
3. Evidence carries a fingerprint of the code it ran on, so stale passes do not count.
4. Spec lock: criteria and their kinds are hashed at approval. A change needs a new approval.
5. The story's tests are seen failing before they are seen passing.
6. Every criterion maps to a named passing test or a human sign off.
7. Project gates live in config, and config edits need approval.
8. A baseline records checks that already fail. A story may not add any.
9. Approve and sign off work only from an interactive terminal, so the agent cannot run them.
10. An independent reviewer with a fresh context. Advisory.
11. CI runs the gates again (v0.2). This is the ground truth.

Stated limit: an agent with a shell can write any local file. These layers stop a careless or overconfident agent. They are not a security boundary.

## 7. State, memory and tokens

```
.ckforge/                 machine owned
  config.json             committed   gates, paths, policy, loop limits
  manifest.json           committed   every file CKForge wrote, with owner class and hash
  bin/ckforge.mjs         committed   pinned runtime that hooks and skills call
  local/                  ignored     checkpoints, gate logs, armed loop, HANDOFF.md
docs/                     visible Markdown, folder configurable
  stories/S-003-slug.md   spec, criteria, status, final verification record
  memory/PROJECT.md, DECISIONS.md, LEARNINGS.md
```

Human Markdown is in a visible folder because Markdown tools, Obsidian included, do not show dot folders. In flight state is local. When a story reaches Done the CLI writes a compact record into the story file, and that is what gets committed.

Memory tiers: the constitution (always loaded), a session digest from `status --brief` (at session start), the active story and project files (on demand), logs (never by default). Before a context clear a handoff note records only what the disk does not already say. It is read once and deleted. The loop suggests a clear at about 100,000 tokens, after a compaction, or after one whole story.

Token budgets, enforced in CKForge's own CI: constitution 400, six skill descriptions 450 in total, reviewer description 50, session digest 300. Fixed overhead is about 1,200 tokens. A skill body is 1,500 at most. A gate summary is 300, with the full log on disk.

## 8. Install model and toolchain

- **Files tracked in a manifest, not a plugin** (TD-05). Every file has one ownership class: managed (CKForge owns it, replaced on update if unmodified), seeded (created once, then the project's), or merged (the user's file, with recorded entries added). Plugins were rejected for v0.1 because they need an install per clone, are specific to one agent, and are not visible in review.
- **A vendored, pinned runtime** (TD-06). One readable JavaScript file is copied into the user's repo, like the Gradle wrapper. Calling `npx` from every hook is slow, needs the network, and can differ per machine.
- **Pipeline:** detect, plan, show, confirm, apply with a journal and atomic writes, write the manifest last. Never overwrites. `init` then `uninstall` must leave the tree as it was.
- **For Claude Code, v0.1 writes:** `.claude/rules/ckforge.md`, `.claude/skills/ckf-*/`, `.claude/agents/ckf-reviewer.md`, merged entries in `.claude/settings.json` and `.gitignore`, the `.ckforge/` files, and seeded memory files. It does not create or edit `CLAUDE.md` or `AGENTS.md`.
- **Existing projects:** add beside, never restructure. Existing docs are adopted by path. Commands are detected and confirmed. Checks that already fail go into a baseline.
- **Toolchain:** TypeScript, ES modules, Node 22 or later, one bundled unminified file, no runtime dependencies, at most two libraries bundled at build time, Node's built in test runner, one package and no monorepo. No telemetry and no network at run time. Git is required.

## 9. MVP scope

v0.1, the Verified Story Loop: one developer installs CKForge into a new or existing git repo, turns an idea into approved stories, and has Claude Code build each story test first, where a story reaches Done only when the CLI has watched the checks pass on the current code.

- **Must have:** the installer with manifest, `update`, `uninstall` and `doctor`. Stories, spec lock, `gate`, baseline, `next`, `status`. A constitution of 400 tokens or less. Six skills: `ckf-plan`, `ckf-build`, `ckf-debug`, `ckf-review`, `ckf-next`, `ckf-handoff`. One reviewer subagent. Three hooks. Approval rules. Memory files. Two run modes on every workflow skill: human in the loop and unattended. One standing authorisation, commit, off by default.
- **Should have (v0.2 to v0.3):** discovery, PRD, architecture and scope skills. "Driven" criteria with captured evidence. Path mapped gates. `gate --ci`. A draft pull request flow through `gh`. Windows.
- **Could have:** a Codex adapter, a plugin channel, RTK and Serena descriptors, parallel lanes in worktrees, Obsidian conveniences.
- **Future:** Cursor, OpenCode and Gemini CLI adapters, CodeGraph, Headroom, team features, a progress report, metrics.
- **Will not build:** anything that calls a model, a hosted service, telemetry, a code index, a replacement for the project's test runner or CI, automatic merge or force push.

Size budget: about 10 commands, 6 skills, 1 subagent, 3 hooks, no runtime dependencies.

## 10. Roadmap

| Milestone | Content | Size in focused days |
|---|---|---|
| M0 | Planning sign off | |
| M1 | Safe install round trip: `init`, `doctor`, `uninstall` on fixture repos with placeholder content | 3 to 5 |
| M2 | Ledger, gates and router, with the run mode | 5 to 7 |
| M3 | Claude Code loop: constitution, skills with both run modes, reviewer, hooks, four headless scenarios | 6 to 10 |
| M4 | Dogfood on CKForge itself and on one different, non Node project. Build `update`. | 5 to 10 |
| M5 | v0.1.0 release | 1 to 2 |

About four to seven weeks of focused work for one developer with an AI pair. The estimates are rough until M1 is done. After v0.1: v0.2 adds the definition track, CI and the pull request flow. v0.3 adds a Codex adapter, path mapped gates and Windows support. v0.4 adds integrations.

M1 is first because damaging someone's repo is the one unrecoverable mistake, the work is fully deterministic and suits TDD, and the reference loop has nothing like it.

## 11. Research findings

**Claude Code, checked against its documentation.**

- Files in `.claude/rules/` load automatically, with no edit to `CLAUDE.md`.
- `AGENTS.md` is read natively only when no `CLAUDE.md` exists.
- Session start hook output is injected up to 10,000 characters.
- A Stop hook can block with a reason. It does not run on user interrupt. The platform ends the turn after eight consecutive hook continuations.
- A hook before tool use can allow, deny or ask.
- Permission rules match by prefix, and the documentation says this is not a security boundary.
- Subagents cannot ask the user questions and do not start with the project's skills loaded.
- A plugin enabled in committed settings must still be installed once per clone.
- Headless mode runs project hooks. Bare mode skips them.

**Comparable toolkits.** The field is crowded: Superpowers, spec-kit, OpenSpec, BMAD-METHOD, Task Master, gstack, GSD Core, Agent OS and others. Most decide "done" by prompt, by structural checks, or by numbers the agent reports about itself. Two already use tool observed evidence in some form. GSD Core has code gates that parse real test reports for the red phase, plus blocking guards. `bmad-loop`, a separate beta orchestrator for BMAD, runs the user's verify commands itself before committing a story. Neither was tried hands on. So CKForge is not first to the idea. The space left is narrow and real: research found no widely adopted kit that is installed from npm, independent of a planning method, working inside the agent's session with no external orchestrator, and where story status changes only when a CLI ran the checks.

**Integrations.**

- RTK is a Rust CLI that shortens command output by rewriting shell commands in a hook before tool use. That is the same hook point as CKForge's guard, and there are user reports of the rewrite being dropped when several hooks match one call.
- Serena is an MCP server for symbol level code navigation. Its application is GPL-3.0.
- "CodeGraph" is the name of several projects. The most used is `colbymchenry/codegraph`, an MCP server with a local index that also adds a section to `CLAUDE.md`.
- Headroom is a Python layer that compresses context by launching the agent through a local proxy with a custom API base URL. It overlaps with RTK.

**Other agents.** `.agents/skills/` is the shared skills folder, and Codex, Cursor, OpenCode and Gemini CLI all read it. Claude Code is not confirmed to. Codex, Cursor and Gemini CLI each have a hook before tool use that can block and a turn end hook that can force a continue. OpenCode has the first through plugins and no documented stop hook. Cursor and OpenCode also read `.claude/skills/`.

**Unverified beyond documentation pages and one news report:** Cursor's documentation now uses the name Grok Build, and Gemini CLI is reported as replaced by Antigravity CLI for some users.

---

## 12. Decisions made, and what is still open

On 2026-12-10 the founder delegated technical and architectural decisions to the CTO, and kept vision, scope, legal and financial matters, releases and destructive operations. Every technical open question was then decided and recorded as a numbered decision (TD-01 to TD-34). The same day the founder accepted the CTO's recommendation on all seven product owner questions and added one requirement: skills must be able to run unattended or with a human in the loop.

### Decided by the CTO

| Topic | Decision | Record |
|---|---|---|
| Build or adopt | Build CKForge. GSD Core and `bmad-loop` are prior art to study, not a base. Based on documentation, not hands on use. Reviewed by the founder and not vetoed. | TD-21 |
| Names | Command `ckforge`, folder `.ckforge/`, prefix `ckf-`. `private: true` until a release is approved. | TD-22 |
| Platforms | Node 22 or later. macOS and Linux in v0.1. Hooks written OS neutral from the first line. Windows CI informational from M1, required in v0.3. | TD-23 |
| Install model | Files tracked in a manifest, not a plugin. A pinned runtime vendored into the repo. | TD-05, TD-06 |
| Workspace folder | `docs/` by default. `docs/ckforge/` when `docs/stories/` or `docs/memory/` already exists with content. | TD-24 |
| Story format | Markdown with YAML front matter and a criteria table, parsed by a bundled library. The final record is committed. In flight state is local. | TD-25 |
| Goal Loop limits | One story is the goal. `next` picks the following story. One fix attempt, then block. Our own stop gate, compared with the native `/goal` in M3. | TD-26 |
| Run modes | `mode` is an attribute of every workflow skill: `hitl` (default) or `unattended`. Set at invocation, else from config. Unattended takes recommended options and logs them, blocks on choices that change what gets built, and never passes a human gate. One standing authorisation in v0.1: commit, off by default. | TD-34 |
| Verification rules | Red required for `feature` and `fix`. Kinds `test` and `manual`, where manual may carry evidence paths. Exit codes, not report parsing. A baseline only a person refreshes. No automatic retries. | TD-27 |
| Git | The CLI only reads git. In human in the loop mode the agent asks before committing. In unattended mode it commits only under the standing authorisation. | TD-28 |
| Output style | One optional setting, off by default, planned for v0.2. | TD-29 |
| Compatibility | Each release states the tested version range. `doctor` warns and never blocks. | TD-30 |
| Scenario tests | Four, headless, before releases, capped at 3 US dollars each. | TD-31 |
| Deferred work | Pull request flow v0.2. Codex adapter, path mapped gates, Windows v0.3. RTK and one code navigation tool v0.4. Headroom and the other adapters later. | TD-32 |
| Unconfirmed platform behaviour | The design does not depend on the answers. Tests are scheduled in M3. | TD-33 |
| Telemetry | None. | TD-19 |

### Decided by the founder on 2026-12-10

| ID | Decision |
|---|---|
| OQ-14 | The v0.1 scope is approved, with unattended mode added. |
| OQ-08 | The Goal Loop in section 5 is what the brief meant. |
| OQ-16 | The reference loop's skills may be adapted in generalised form. The project stays unnamed. |
| OQ-21 | Open source, solo builder first, no commercial plan in v0.1. |
| OQ-02 | MIT. Public from v0.1.0. |
| OQ-23 | A small fixed cap per scenario test, set at 3 US dollars. |
| OQ-01 | The npm name was checked: `ckforge` was free on the public registry on 2026-12-10. It is not reserved. |

### Still with the founder

| Item | Recommendation | Needed by |
|---|---|---|
| The go ahead to start implementation (M1) | Give it. Nothing else blocks M1. | Before any code |
| OQ-33. The name on the copyright line of the MIT licence | The name on the founder's GitHub account | Before release |
| OQ-34. Whether to secure the npm name before v0.1.0 | Publish a first alpha at the end of M1, with approval. Do not publish an empty placeholder. | End of M1 |

Standing approvals that are always the founder's: every publish or release, any change of vision or large change of scope, any destructive operation.

### Scheduled tests

- M2, before the gate is designed: read how GSD Core parses test reports and how its guards block. Record what to borrow.
- M3: does the guard still run in bypass permission mode. Do several hooks on one tool call interfere. Does the native `/goal` make our stop gate unnecessary.
- Before any second adapter: does Claude Code read `.agents/skills/`. What is the current status of Cursor and Gemini CLI.

### Assumptions still in force

1. The unit of work is a story with acceptance criteria.
2. Estimates assume one developer with an AI pair.

---

## 13. What I want reviewed

Review the whole plan, but spend most of your effort on these eight points. They are where a second opinion is worth the most.

1. **The trust model (section 6).** Find ways an agent could still get a story marked Done without the work being right. Which layer is weakest? What cheap addition would close the largest hole?

2. **Unattended mode (TD-34 in section 12, and section 5).** I asked for it today, so it is the newest and least examined part. Is "a prompt nobody can answer becomes deny and block" the right rule? What can go wrong when nobody is watching? Is the commit authorisation safe enough? Which limits are missing?

3. **The install model (section 8).** Files tracked in a manifest, plus a pinned runtime file committed into each repo, instead of a plugin. Is that the right call for the stated goals? What will hurt later?

4. **The scope of v0.1 (section 9).** Is it small enough for one person to build and maintain, and large enough to be worth using? What would you cut? What would you add back?

5. **Build or adopt (TD-21 in section 12, and section 11).** The CTO decided to build from documentation alone, without running GSD Core or `bmad-loop`. Challenge that. If you know these tools, say what the CTO got wrong about them.

6. **The architecture (sections 3 and 4).** Is "three planes and one seam" sound? Is anything in the wrong place? Is anything over engineered for a first release?

7. **The order of work and the estimates (section 10).** Is the installer the right first milestone? Are the sizes believable?

8. **Risks nobody has named.** Technical, product, legal, or to do with the agent platforms changing under the project.

## 14. How to answer

Give me four parts, in this order.

**A. Verdict.** Three or four sentences. Is the plan sound enough to start the first milestone, and what is the single most important thing to change first?

**B. Findings.** A numbered list, most serious first. For each finding:

- what is wrong or risky, in one or two sentences
- which part of the plan it concerns: the section number, and the TD or OQ id if there is one
- how serious it is: "blocks M1", "change before v0.1", or "consider"
- why, with your reasoning
- the change you propose

**C. What you would keep.** The decisions you think are right and should not be reopened, each with one line of reasoning. Keep this part short.

**D. Questions for me.** Anything you need from the founder to judge the plan better.

Go for depth over coverage. Ten findings with real reasoning are worth more than thirty one line remarks.

## 15. Ground rules

- **Say what you know and what you are inferring.** The plan refers to tools and platform features as they were on 2026-12-10: Claude Code hooks, skills and subagents, GSD Core, `bmad-loop`, RTK, Serena, CodeGraph, Headroom, Codex, Cursor, OpenCode and Gemini CLI. Your knowledge of them may be older than that. Where a finding depends on a fact about one of them, say whether you know it, are inferring it, or looked it up just now. Do not state a guess as a fact. If you can browse, check. If you cannot, mark the point as unverified.
- **Do not rewrite the plan and do not write code.** I want a review.
- **Do not soften.** If a decision is wrong, say it is wrong.
- **Leave my own decisions alone unless one is a serious mistake.** Open source, the MIT licence, solo builder first, and having both run modes in v0.1 are my choices. If you think one of them will sink the project, say so once and explain why.
- **Stay within what is written.** If this summary does not say how something works, ask in part D. Do not fill the gap with an assumption and then criticise the assumption.
- **The private project behind the reference loop is not named here on purpose.** Do not ask for it.
