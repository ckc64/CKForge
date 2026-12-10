# DOGGO Stack: Product Vision

| | |
|---|---|
| Status | Draft of 2026-12-10. The vision belongs to the founder, and changes to it need the founder's approval. The founder renamed the product DOGGO Stack the same day and gave it its tagline (TD-48). |
| Date | 2026-12-10 |
| Related | [PRD.md](PRD.md), [MVP_SCOPE.md](MVP_SCOPE.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) |

## In one sentence

**Bark less. Build better.**

DOGGO Stack makes the AI coding agent you already use work like a disciplined engineer: it knows what is next, it remembers across sessions, and it cannot call work finished until the checks have been seen to pass.

## The problem

AI coding agents are fast and capable, and they are unreliable in three specific ways.

1. **They report success they did not earn.** "All tests pass" is a sentence, not an observation.
2. **They forget.** A long session blurs. A new session starts from nothing. After a compaction, details recalled from memory may be wrong.
3. **Their discipline is whatever the last prompt said.** Good process exists in one developer's head or in one repo's custom setup, and it does not travel.

Developers answer this by hand building skills, hooks and scripts per project. That works. The founder's own loop is proof: a router that works out every next step from files, gates that run from the changed paths, a guard hook, blockers and context handoffs. But a hand built loop is trapped in the repo it was written for. It cannot be installed, updated or removed anywhere else.

## The vision

A developer runs one command in any repo. From then on, every piece of work follows the same path: a clear spec with testable criteria, a failing test first, code, checks run by a tool and not by the agent's say so, an independent review, and a record of what was verified. The agent can be cleared, swapped or interrupted at any point, and the work continues from the files.

In the agent, two commands carry it: `/doghouse` sets up and looks after the install, and `/unleash` does the work.

The developer keeps their agent, their editor, their test runner and their repo layout. DOGGO Stack adds process, memory and proof, and stays out of the way of everything else.

## Who it is for

**First: the solo builder** who ships real products with Claude Code every day and has been burned by "done" that was not done. This is the founder, which means the first user is in the room.

**Next: small teams** that want every repo and every session to follow the same rules.

**Later: freelancers and agencies** who need to show a client what was verified.

## What it is, and is not

| DOGGO Stack is | DOGGO Stack is not |
|---|---|
| A toolkit that installs into your repo | Another AI coding assistant |
| A deterministic CLI plus content the agent reads | An agent runtime or a model caller |
| Plain files you can read, diff and delete | A hosted service or a database |
| A process the agent follows | A replacement for your test runner, linter or CI |
| Optional about every outside tool | A bundle of integrations you must accept |
| Honest about what it observed | A source of confident summaries |

## Product principles

1. **Evidence over assertion.** Status changes only when a tool observed the result. The agent's summary is never the record.
2. **Disk over memory.** Anything that matters is in a file. The conversation is disposable.
3. **Add beside, never restructure.** An existing project keeps its layout, commands and conventions. Everything DOGGO Stack writes can be removed.
4. **Small by default.** A small always loaded footprint, a small command set, no dependencies, nothing installed that was not asked for.
5. **The developer decides.** Approval for anything destructive or high impact. No merging, ever. Blockers stop the work and explain themselves.
6. **Use the platform.** Where the agent has a native feature, DOGGO Stack uses it and does not compete with it.
7. **Say what is true.** Including the limits. Local checks deter a careless agent. They do not make forgery impossible. CI is the ground truth.

## Where DOGGO Stack sits

The field is crowded and moving fast. This table is from research on 2026-12-10. Adoption figures are GitHub stars on that date and are only a rough signal.

| Toolkit | How it installs | How "done" is decided | Stars |
|---|---|---|---|
| mattpocock/skills | Plugin or skills installer | Prompt only | 343k |
| Superpowers | Plugin | Prompt only. Verification is a skill. | 335k |
| spec-kit | Its own CLI | Prompt, with human review gates in a workflow runner. No test gate. | 155k |
| gstack | Clone and setup, or plugin | A guard for destructive commands and a stop hook that checks required outputs exist. | 143k |
| OpenSpec | Its own CLI | Structural validation, and a check that task boxes are ticked. | 77k |
| BMAD-METHOD | `npx` | Prompt in the core. A separate beta orchestrator, `bmad-loop`, runs the user's verify commands before it commits a story. | 56k |
| Task Master | npm CLI and MCP server | A state machine for red, green, commit, where the agent runs the tests and reports the counts itself. | 29k |
| GSD Core | `npx` | Blocking guards, and code gates including one that parses real test reports as evidence of the red phase. Phase verification by a model. | 12k (its archived predecessor: 64k) |
| Agent OS | Shell script | Prompt only. | 6k |

### What this means, plainly

**DOGGO Stack is not first to the idea of tool observed evidence.** GSD Core parses real test reports for its red phase gate. `bmad-loop` runs verify commands itself before committing. Any claim that DOGGO Stack invented this would be wrong.

**Most of the field still lets the agent decide.** The gates that exist mostly check structure, the presence of an output, or numbers the agent reports about itself.

**The open space is narrow and real.** Research found no widely adopted kit that is all of these at once: installed from npm, independent of any one planning method, working inside the agent's own session with no external orchestrator, and where a story's status changes only when a CLI ran the checks and recorded the result.

### The bet

DOGGO Stack competes on four things together, not on any one.

1. **Completion gated at the story level**, with the supporting pieces that make a gate hard to talk around: a locked spec, approval only from a real terminal, a fingerprint of the code the checks ran on, and a criterion by criterion record.
2. **An installer that respects existing repos**: a manifest, a dry run, no overwrites, and a tested round trip back to the original tree.
3. **A measured context footprint**, with budgets enforced in CI.
4. **Process without a method.** It does not require a particular planning philosophy, persona set or document tree. A bug fix is a story with no PRD.

It does not compete on the number of skills, personas or supported agents. Others are far ahead there and that race has no finish line.

### Build or adopt

The question was asked seriously: if GSD Core or `bmad-loop` already does what is needed, contributing to it is cheaper than a new project. The decision is to build (TD-21 in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md)). GSD Core brings a full planning method of its own and gates the red phase, not story completion. `bmad-loop` is an external orchestrator tied to one method. Neither can carry the founder's own loop without replacing it. This judgement first rested on their documentation. A hands on check on 2026-12-10 confirmed it: neither tool observes its own checks, uninstalls cleanly and stops for a person, all three (TD-21). Both remain prior art, and a few of their ideas are taken into the build. The founder reviewed the decision on 2026-12-10 and let it stand.

## Why this can work

- **It starts from a working system.** The reference loop already runs real features through spec, test first build, gates, verification and review, and has done so across dozens of features. DOGGO Stack is an extraction, not an invention.
- **The first user is the builder.** Every release is dogfooded on real work before anyone else sees it.
- **The hard part is deterministic.** The installer, the ledger and the router are ordinary software that can be tested exactly. Only the content needs judgement.
- **The standards are converging.** `AGENTS.md` and `SKILL.md` are read by most agents, and most have hooks before tool use and at turn end. Portability is cheaper than it was a year ago.

## What success looks like

**At v0.1 (about six weeks of focused work)**

- DOGGO Stack builds itself with its own loop.
- It runs in at least one other real project on a different stack.
- No story has been marked Done without a passing gate on the current code, by construction.
- Install and uninstall leave an existing repo exactly as it was.

**Six months after v0.1**

- The founder uses it in every active project and has retired the hand built loop.
- A small number of outside users have run it on real work and stayed. Ten who keep using it matters more than a thousand who starred it.
- A second agent is supported, most likely Codex.
- The definition track (discovery, PRD, architecture) is shipped and has been used to start a real product.

**Signs the vision is wrong**

- The loop needs project specific logic everywhere it goes, so it cannot be a general tool.
- Users switch the gates off because they slow small changes too much.
- The platform ships evidence gated completion natively and well.
- Nobody but the founder adopts it within six months.

Each of these has a decision point in [ROADMAP.md](ROADMAP.md).

## Risks to the vision

| Risk | Why it is serious | Response |
|---|---|---|
| A crowded field | Hundreds of thousands of developers already use something else. | Compete on a checkable property, not on volume. Stay small. |
| The platform absorbs it | Agents now ship goal loops, task lists and memory natively. | Stay thin and build on those features. Keep the value in evidence and in the installer. |
| The lifecycle vision pulls scope wide | Twelve steps, six roles and seven integrations cannot be built and maintained by one person. | v0.1 is the delivery loop. Everything else waits for evidence of need. |
| The reference loop does not generalise | It was shaped by one project's structure. | A second, different project is a release gate. |
| Moving targets | Research found two of the brief's four future agents renamed or being replaced within the last six months. | Build one adapter. Design the seam. Do not chase. |
