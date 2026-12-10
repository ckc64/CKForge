import { JournalError, LockHeldError, UnsafePathError } from "../core/fsx.ts";
import { ManifestError, SchemaTooNewError } from "../core/manifest.ts";
import { version } from "../core/version.ts";
import { doctor } from "./commands/doctor.ts";
import { hook } from "./commands/hook.ts";
import { init } from "./commands/init.ts";
import { uninstall } from "./commands/uninstall.ts";
import { EXIT, type Io, stdio, UsageError } from "./io.ts";

export type Command = (args: string[], io: Io) => number;

// One entry per command. Each lives in its own file under ./commands.
// `hook` is not in the help: agents call it, people do not.
const commands: Record<string, Command> = { init, uninstall, doctor, hook };

const USAGE = `ckforge ${version()}

Usage: ckforge <command> [options]

Commands:
  init        Set CKForge up in this project
                --dry-run   show what would be written, and write nothing
                --yes       do not ask before writing
  uninstall   Take CKForge out of this project again
                --yes       do not ask before removing
                --purge     also delete CKForge files that you edited to hold your own settings
  doctor      Check that the install is healthy, and say what to do about each problem
                --repair    put right an interrupted run, and rebuild a lost manifest

Options:
  --version   Print the version
  --help      Print this help`;

// Errors that say plainly what is wrong and that nothing was changed. Anything else is a bug and keeps its trace.
const EXPECTED = [LockHeldError, UnsafePathError, JournalError, ManifestError, SchemaTooNewError];

export async function main(argv: string[], io: Io = stdio): Promise<number> {
  const [first, ...rest] = argv;
  if (first === "--version" || first === "-v") {
    io.out(version());
    return EXIT.ok;
  }
  if (first === undefined || first === "--help" || first === "-h" || first === "help") {
    io.out(USAGE);
    return EXIT.ok;
  }
  const command = commands[first];
  if (!command) {
    io.err(`ckforge: unknown command "${first}". Run "ckforge --help" for the list.`);
    return EXIT.usage;
  }
  try {
    return command(rest, io);
  } catch (error) {
    if (error instanceof UsageError) {
      io.err(error.message);
      return EXIT.usage;
    }
    if (EXPECTED.some((kind) => error instanceof kind)) {
      io.err(`ckforge ${first}: ${(error as Error).message}`);
      return EXIT.failed;
    }
    throw error;
  }
}
