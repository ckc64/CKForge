# CKForge: review request for milestone M1 (the safe installer)

You reviewed CKForge's Phase 1 plan earlier. Thank you: seven of your eight findings changed the plan (TD-35 to TD-41). The first milestone is now built, and this is a request to review the code with the same critical eye.

## Where to look

- Repository: https://github.com/ckc64/CKForge, branch `m1-safe-install`. It is public.
- One commit per story, S-001 to S-009, then one commit for the docs. Only the last commit was checked as a whole: each earlier commit holds the final version of its own files, so an earlier commit may not build on its own.
- Plan and decisions: `docs/ROADMAP.md` (M1 and its 16 exit criteria), `docs/TECHNICAL_DECISIONS.md` (TD-39 recovery, TD-40 adapter contract, TD-44 details settled while building), stories in `docs/stories/`.

## What M1 is

CKForge is installed with `npx ckforge init` into a user's existing git repo, and must be removable without a trace. M1 builds only that installer. The installed content is a placeholder: one rule file, one skill and one hook entry for Claude Code. No real workflow, gate or loop exists yet.

Commands: `init` (`--dry-run`, `--yes`), `uninstall` (`--yes`, `--purge`), `doctor` (`--repair`), and `hook`, which the installed hook entry calls and which always exits with success in M1.

## How it works, in short

- **Safe writes** (`src/core/fsx.ts`). One lock file per project naming the process that holds it. Every command first rolls back any unfinished journal. A write ahead journal records each step with the content before and after. Each file is written to a temporary name and renamed. Deleting the journal is the single commit point. Recovery never overwrites a file that changed after the interrupted run: it reports it instead.
- **Manifest** (`src/core/manifest.ts`). It records every file with its ownership class (managed, seeded, merged), a content hash that ignores line endings, and the adapter that asked for it. It also records the folders the install made. It is written last on install and removed first on uninstall. A newer schema stops the runtime.
- **Merging into the user's files** (`src/core/merge.ts`). A hook entry goes into `.claude/settings.json` and a marked block into `.gitignore`. JSON is parsed only to find positions, with `jsonc-parser`'s `parseTree`. The insertion text is written by CKForge in the file's own indent and line ending style, because the library's own edit function reformatted neighbouring lines. The manifest keeps the exact text added, the text it replaced (for example the inside of an empty `{}`), and how many parent keys were created. Removal finds the entry by what identifies it (the runtime path in the command, or the block's marker comments) and only then uses the recorded text to restore exact bytes. Without a record, it generates stripped candidates and keeps the one from which adding the entry again gives back the current file.
- **Planning** (`src/core/plan.ts`, `src/core/remove.ts`). Pure reads. Install actions: create, merge, adopt (our content already there), keep, skip, collision. A collision stops the whole install and nothing is written. Under the lock the plan is made again and compared with the one shown; if the project changed meanwhile, nothing is written.
- **Adapter seam** (`src/core/adapter.ts`, `src/adapters/claude-code/`). The adapter returns a plan and never writes. A test fails if any core file imports an adapter or names an agent's paths or events.
- **Lost manifest** (`doctor --repair`, and `uninstall` without a manifest). The record is rebuilt from what this version ships. A file counts as CKForge's only if its content matches exactly. Anything else at a CKForge path is the user's: kept and reported.

## What the tests show

212 tests, all passing on macOS with Node 24, along with the type check and lint. CI on GitHub (macOS and Linux, Node 22 and 24) has not run yet.

- Every fixture (empty, Node project with its own Claude Code setup, non Node, mobile, dirty tree, collision, own `.gitignore`) goes through `init` then `uninstall` and comes back byte for byte, including mode bits.
- `init` and `uninstall` are killed after every single file system write, by a preload that wraps Node's sync fs calls. Each cut point must leave a repo that the next command returns to exactly the old or the new state.
- Settings files with CRLF, tabs, one line, comments, no final newline, an empty object and an existing list of the same event all round trip byte for byte.
- `doctor`, the manifest rebuild, collisions, a newer schema, a held lock, an old install and edited files each have tests.

These tests found real bugs during the build: a crash at certain points left an empty state folder that the next command did not notice; removing a recorded insertion could leave a stray comma when the user had added a key beside it; and `doctor` reported "healthy" after a repair while a file was missing.

## Known weak spots

1. A folder the user made empty, at a path CKForge also uses, is removed by `uninstall` after a manifest rebuild, because a rebuild cannot tell who made it.
2. A stale lock is detected by checking whether its process id is alive. A reused process id would make a stale lock look held: the command refuses, and nothing is damaged.
3. Confirmation reads standard input one byte at a time, synchronously, with a short wait when input is not ready.
4. The hook command uses shell style `"$CLAUDE_PROJECT_DIR/..."`. Windows is not tested; its CI job only reports.
5. The hook entry goes into the shared `.claude/settings.json`, so the whole team gets it, rather than into the personal `settings.local.json`. The reversible merge is the price of that choice.
6. When an entry of ours was changed by the user, uninstall leaves it in place. It then calls a runtime that is gone; uninstall says so and tells the user to remove it by hand.

## What I would like from you

Please be adversarial. Look for ways a user could lose data or end up in a state that neither `uninstall` nor `doctor --repair` can explain. In particular:

1. Can any sequence of user edits, crashes and commands make `uninstall` delete or change a byte the user wrote?
2. Is the journal and recovery design sound? Look at the order of steps, the commit point, and the rule that recovery never overwrites a file changed since.
3. Is the merge removal logic (`unmerge`, its candidates and the check that recorded text is trusted only when it agrees with a structural removal) correct, or can it pick a wrong candidate?
4. Is the rebuild after manifest loss safe? Look at the strict content match, the handling of seeded files, and the `created` guess for merged files.
5. Does anything in core leak knowledge of Claude Code despite the boundary test?
6. Is the test approach (cut after each write, byte for byte snapshots) missing a class of failure, such as concurrency, permissions, case insensitive file systems or symbolic links?
7. Anything in the CLI's behaviour or wording that would confuse a first time user.

For each finding, please give: what is wrong, a concrete scenario that shows it, how severe it is (data loss, wrong state, confusing, minor), and the change you suggest. Please say plainly when you think something is fine, so it does not get changed for no reason.
