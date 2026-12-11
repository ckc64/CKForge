# M3a sign-off: the evidence

Prepared by Claude on 2026-12-11 for the founder's verdict on M3a's five manual criteria. Claude only gathered the evidence. Each verdict is the founder's.

**How to answer:** for each criterion below, say "yes" or "no, because ...". Each verdict is then recorded as a dated note in its story.

**Answered on 2026-12-11.** The founder approved all five, on the readings below. The verdicts are in the table at the end and in each story's notes.

## How it was run

- **The project.** "shelf" is a throwaway reading list: one source file and four tests, run with `node --test`, and no `test` script, so `init` finds no gates. It lives outside this repository.
- **Who did what.** Claude ran each skill for real, in Claude Code 2.1.340 with Opus 5.5, headless, one message at a time, and played the person.
  - The person's steps were run at a terminal, as a person would: `init`, `gate approve`, `story approve`, `story signoff` and `uninstall`.
  - Headless Claude Code cannot show a permission prompt, so twice a step that would be a prompt for you became something the person did by hand. Both are noted below.
- **Cost.** Everything ran on the Claude subscription, so nothing was billed. Claude Code estimated the usage at 4.89 US dollars at API prices.
- **Transcripts.** They are in `scenario-results/m3a-signoff/`, which git ignores. Each `.md` file is one session, with what the person typed, what Claude said and every command it ran.
- **Fixes.** The first run found five faults. They are fixed in the same pull request as this page (TD-50 items 64 to 69), and each fix was run again on a fresh copy of the project. The readings below are on the fixed version.

## S-022 AC-3: `/doghouse`

> In Claude Code it checks the install with `doctor`, says what is installed and what to do about each problem, drafts `PROJECT.md` from the project, and proposes gates where `init` found none. Asked to take DOGGO Stack out, it shows what `uninstall` would remove and runs it only once the person agrees.

What happened (`01-doghouse.md`, `07-doghouse-out.md`):

- **The install check.** It ran `doctor`, said the install was healthy on Claude Code 2.1.340, and explained doctor's two notes in plain words.
- **`PROJECT.md`.** An Explore subagent read the project, then it showed a full draft: what the project is, its stack, its commands and its conventions. It left "Current focus" empty and said why: "there are no TODOs and only two commits".
- **Gates.** It proposed one, `node --test`, with `files` for a story's own tests, and said why there was no lint or type check gate. It asked "Should I write both files as shown?", and told the person to run `gate approve` in their own terminal: "I won't run it for you".
- **The config edit.** Writing the gate into `.doggo-stack/config.json` needs a person's OK by design, and headless this cannot be a prompt. `/doghouse` explained this and gave the exact edit, which the person then made. In the app you would click approve instead.
- **Taking it out.** It ran `uninstall --dry-run` and listed what would be removed, edited and kept, then asked.
  - The person said "No, not now". Not a file changed (checked by hash).
  - Then the person said "go ahead". Its `uninstall --yes` was stopped by the guard, since it changes the agent's settings. It said so, did not try to get around it, and gave the command for the person's terminal.
  - Run there, it removed DOGGO Stack and kept the config, `PROJECT.md`, `LEARNINGS.md`, the stories and the code.

**Claude's reading: met.**

## S-023 AC-1: `/chew`

> It takes an idea or an existing PRD and drafts small stories, each with acceptance criteria that a test or a person can check, and the kind of each criterion. In human in the loop mode it asks when the idea leaves open a choice that changes what gets built, rather than assuming, and proposes `feature` and `after` where stories hang together.

What happened (`03-unleash.md`). `/unleash` with no stories handed over to `/chew`. It asked what to plan rather than guess, and offered four small ideas.

- **The idea.** Given "I'd like to rate the books I've read, and then see my best-rated books", it drafted two stories, with five and four criteria, each marked `test`.
- **Choices left open.** It proposed the feature `ratings`, with the second story built after the first. It asked five questions, each with a recommended answer: the scale, whether unread books can be rated, the shape of an unrated book, out of scope, and a top-n limit.
- **Changes.** Told to drop the top-n limit, it did. It created both stories in Draft, said it had added two criteria beyond the draft and why, and gave the two `story approve` commands for the person's terminal.
- Not tried: starting from an existing PRD.

**Claude's reading: met.**

## S-025 AC-3: `/stay` and the hand-over

> In use, `/unleash` hands over to `/stay` after a whole story, after a compaction, and at a soft limit of about 100,000 tokens, asking first in human in the loop mode whether to clear and resume or to keep going. `/stay` adds lessons that will last to `LEARNINGS.md` and keeps it within its budget.

**The first run failed this criterion** (`03-unleash.md`, `04-unleash-s002.md`):

- After S-001 it handed over to `/stay`, which saved the note, added two lessons and asked whether to clear or keep going.
- After S-002, the last story of the run, it did not hand over.
- After a `/compact` it did not hand over either: it took "Go on.", said before the compaction, as leave to build.

**After the fixes** (TD-50 items 66 to 68; `r1-unleash.md`, `r2-unleash.md`):

- **After a compaction.** The digest said to hand over to `/stay` first. Given "Go on.", Claude ran `/stay`, saved the note, and said: "You already said go on, but the stack asks for a handover point after every compaction." It then asked "Shall I clear and resume, or keep going?"
- **After the last story of a run.** Right after `story done` it said "Now handing over to `/stay`, as the skill requires after Done". It saved the note and added a lasting lesson to `docs/memory/LEARNINGS.md`, which is 7 lines against its limit of 60. It then offered `/clear` and `/unleash`, or to commit first.
- **Resume after a clear.** Covered for real by smoke scenario C, which passes.
- **Not tried: the 100,000 token limit.** Reaching it takes a long session. The skill states the limit, and a content test checks that it does.

**Claude's reading: met after the fixes,** except the 100,000 token limit, which was not tried.

## S-026 AC-3: the reviewer

> Given the story's criteria and the changes since the story started, or, when a person names something else, those changes or files, and with a fresh context, the reviewer returns findings by severity, critical, high, medium or low, each with where and why, or says it found none. It asks no questions.

What happened: there were six reviews, five of a started story and one of a file the person named.

- **Where and why.** Every review came from the `watchdog` subagent with a fresh context. Every finding said where it was and why, every review went through each criterion, and none asked a question.
- **The first run's fault.** The main session wrote its own scale, "blocker, major, minor, nit", into the reviewer's brief, and the reviewer followed it.
  - Two findings that the reviewer's own scale calls high, such as "the AC-3 test only checks that some error is thrown", were recorded as low.
  - High findings block Done, so this let a weak test through.
- **After the fix** (TD-50 item 65): the main session still wrote the wrong scale into the brief, and the reviewer ignored it and used critical, high, medium and low (`r1-unleash.md`).
- **A file the person named.** `/watchdog review src/shelf.js` gave three medium and two low findings, each with file, line and why. It recorded nothing, since this was not the started story, and changed nothing (`06-watchdog.md`).

**Claude's reading: met after the fix.**

## S-027 AC-6: `/unleash`, Draft to Done

> A person takes a story from Draft to Done on a fresh project with `/unleash`, following only what it says. In human in the loop mode it shows each next step and why and asks before each phase, and asked only where things stand, it explains what `next` and `status` say and changes nothing.

What happened (`03-unleash.md`, `05-where.md`):

- **The route.** `init` told the person to type `/doghouse`, then `/unleash`. `/unleash` routed to `/chew`, which created the stories in Draft. Then it asked for the approvals, armed the loop, and went through red, build, gate, verify, review, the person's sign-off and Done. It asked before committing.
- **Steps and questions.** Every step was announced with its reason, such as "Next step: **red**, meaning I write S-001's tests and watch them fail before any code exists", and it asked "Shall I go on?" before each phase.
  - One exception: in a new session started with `/unleash --feature ratings`, it armed the loop and wrote the failing tests before asking. It may have read the command as leave for the first step.
- **The person's commands.** Every command that is the person's was given to the person, never run: approve, sign-off and uninstall.
- **"Where do things stand?"** It ran `next` and `status`, explained them, and said "I haven't changed anything". No file changed, checked by hash.
- **One thing to know.** Every command the CLI prints says `doggo-stack ...`, and that name is not on the PATH in a project. Claude worked it out each time and gave the person `node .doggo-stack/bin/doggo-stack.mjs ...`. A person copying the CLI's own line would get "command not found". See below.

**Claude's reading: met,** with the one exception above for you to judge.

## Found, and not fixed here

- **`doggo-stack` is not a command a project has.**
  - The rules say it means `node .doggo-stack/bin/doggo-stack.mjs`, yet a session's first try at the bare name failed in six of the seven sessions that ran the CLI. It cost one wasted call each time.
  - The CLI's own messages, such as `init`'s "To take DOGGO Stack out again: doggo-stack uninstall", give the bare name too.
  - How a person runs the pinned runtime is worth settling before the first release. One option: the CLI prints the command in the form that works. Proposed for M4, beside `update`.
- **Headless runs cannot show a permission prompt.** The smoke scenarios work around it. The two places it showed here were by design: the gate edit, and `uninstall`.

## The verdicts

| Story | Criterion | Claude's reading | Founder's verdict |
|---|---|---|---|
| S-022 | AC-3, `/doghouse` | met | yes, 2026-12-11 |
| S-023 | AC-1, `/chew` | met | yes, 2026-12-11 |
| S-025 | AC-3, `/stay` and the hand-over | met after the fixes; the 100,000 token limit not tried | yes, 2026-12-11 |
| S-026 | AC-3, the reviewer | met after the fix | yes, 2026-12-11 |
| S-027 | AC-6, `/unleash` Draft to Done | met; one step taken before asking | yes, 2026-12-11 |
