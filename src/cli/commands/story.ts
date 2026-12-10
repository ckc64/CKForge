// `doggo-stack story`: the commands that work on story files (TD-25, TD-46).
// S-010 adds `new`. Approving, starting, blocking and closing a story join it in later stories.
import { detect } from "../../core/detect.ts";
import { applyTransaction, withProject } from "../../core/fsx.ts";
import { storiesFolder, takenNumbers } from "../../core/ledger.ts";
import { newStoryText, nextStoryId, parseStory, slugify } from "../../core/story.ts";
import { adapters } from "../adapters.ts";
import { EXIT, type Io, UsageError } from "../io.ts";
import { cannotRun, isExpected, reportRecovery } from "./shared.ts";

type Subcommand = (args: string[], io: Io) => number;

const subcommands: Record<string, Subcommand> = { new: storyNew };

export function story(args: string[], io: Io): number {
  const [name, ...rest] = args;
  const names = Object.keys(subcommands).join(", ");
  if (name === undefined) throw new UsageError(`doggo-stack story: say what to do. It takes: ${names}.`);
  const run = Object.hasOwn(subcommands, name) ? subcommands[name] : undefined;
  if (!run) throw new UsageError(`doggo-stack story: unknown subcommand "${name}". It takes: ${names}.`);
  try {
    return run(rest, io);
  } catch (error) {
    if (!isExpected(error)) throw error;
    io.err(`doggo-stack story ${name}: ${error.message}`);
    return EXIT.failed;
  }
}

// Words after `new` make the title. `--` ends the options, so a title may start with a hyphen.
function readTitle(args: string[]): string {
  const words: string[] = [];
  let options = true;
  for (const arg of args) {
    if (options && arg === "--") options = false;
    else if (options && arg.startsWith("-") && arg !== "-")
      throw new UsageError(`doggo-stack story new: unknown option "${arg}". It takes none.`);
    else words.push(arg);
  }
  const title = words.join(" ").trim();
  if (title === "")
    throw new UsageError(
      'doggo-stack story new: give the story a title, for example: doggo-stack story new "Sign in with email"',
    );
  if (/[\r\n]/.test(title)) throw new UsageError("doggo-stack story new: the title must be one line.");
  return title;
}

// Creates a story in Draft at the next free id. It never overwrites a file (S-010, AC-6).
function storyNew(args: string[], io: Io): number {
  const title = readTitle(args);
  const found = detect(io.cwd, adapters, io.nodeVersion);
  const problem = cannotRun("story new", found);
  if (problem) {
    io.err(problem);
    return EXIT.failed;
  }
  const install = found.install;
  if (install.state === "none") {
    io.err('doggo-stack story new: DOGGO Stack is not set up in this project. Run "doggo-stack init" first.');
    return EXIT.failed;
  }
  if (install.state === "newer" || install.state === "unreadable") {
    io.err(`doggo-stack story new: ${install.why}`);
    return EXIT.failed;
  }
  const root = found.root as string;

  return withProject(root, "story new", (recovered) => {
    reportRecovery(io, recovered);
    const folder = storiesFolder(root);
    const id = nextStoryId(takenNumbers(root, folder));
    const path = `${folder}/${id}-${slugify(title)}.md`;
    const content = newStoryText(id, title);
    // A title that would not read back as written is caught here, before anything is written.
    if (parseStory(content, path).title !== title) throw new Error(`the title did not read back as written: ${title}`);
    // Nothing may be at the path. The number is above every one in the folder, and the write checks again.
    applyTransaction(root, "story new", { writes: [{ path, content, expect: null }] });
    io.out(`Created ${path}, story ${id}, in Draft.`);
    io.out(
      `Next: write the story and its acceptance criteria, then approve it in a terminal with "doggo-stack story approve ${id}".`,
    );
    return EXIT.ok;
  });
}
