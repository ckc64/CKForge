// Everything the CLI says, asks or reads about its surroundings goes through this, so tests can stand in for it.
import { readSync } from "node:fs";

export interface Io {
  out(text: string): void;
  err(text: string): void;
  // Asks a question and returns the line that was typed. Null when no answer can be had.
  ask(question: string): string | null;
  cwd: string;
  nodeVersion: string;
  // True when a person can be at this terminal: both input and output are one. An approval needs it (T9), so an
  // agent running a command, whose input and output are pipes, can never give one.
  terminal: boolean;
}

// Reads one line from standard input, a byte at a time so that nothing meant for a later question is taken.
function readLine(): string | null {
  const byte = Buffer.alloc(1);
  const bytes: number[] = [];
  const text = () => Buffer.from(bytes).toString("utf8").replace(/\r$/, "");
  for (;;) {
    let count = 0;
    try {
      count = readSync(0, byte, 0, 1, null);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "EAGAIN") {
        // Input is open and has nothing yet. Wait a moment and look again.
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
        continue;
      }
      if (code !== "EOF") throw error;
    }
    if (count === 0) return bytes.length > 0 ? text() : null;
    if (byte[0] === 10) return text();
    bytes.push(byte[0] ?? 0);
  }
}

export const stdio: Io = {
  out: (text) => process.stdout.write(`${text}\n`),
  err: (text) => process.stderr.write(`${text}\n`),
  ask: (question) => {
    process.stdout.write(question);
    return readLine();
  },
  get cwd() {
    return process.cwd();
  },
  nodeVersion: process.versions.node,
  get terminal() {
    return process.stdin.isTTY === true && process.stdout.isTTY === true;
  },
};

// Only a clear yes counts. No answer, or anything else, is a no.
export const saidYes = (answer: string | null) => /^(y|yes)$/i.test((answer ?? "").trim());

// Exit codes. A usage error is distinct, so scripts can tell "you called it wrong" from "it failed".
export const EXIT = { ok: 0, failed: 1, usage: 2 } as const;

export class UsageError extends Error {}

// Reads the options of a command. Anything it does not know is a usage error: a typo must not be ignored.
export function parseFlags(command: string, args: string[], allowed: string[]): Set<string> {
  for (const arg of args) {
    if (!allowed.includes(arg)) {
      const kind = arg.startsWith("-") ? "option" : "argument";
      const known = allowed.length > 0 ? ` It takes: ${allowed.join(", ")}.` : "";
      throw new UsageError(`doggo-stack ${command}: unknown ${kind} "${arg}".${known}`);
    }
  }
  return new Set(args);
}
