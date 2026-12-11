// The scenario runner (S-032, TD-31): starts Claude Code headless on a fixture project, with a spend cap passed to
// its own budget option, and keeps what it did, so that a scenario can check the files afterwards. It runs on demand
// and before a release, through "npm run scenarios", never on every commit: each run costs money.
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { version } from "../../src/core/version.ts";

// The cap the founder accepted for one scenario, in US dollars (TD-31). A scenario of two sessions shares it.
export const SCENARIO_BUDGET_USD = 3;

// The model of a run. Sonnet keeps a whole loop inside the cap. Set DOGGO_STACK_SCENARIO_MODEL to run another.
export const scenarioModel = (): string => process.env.DOGGO_STACK_SCENARIO_MODEL || "sonnet";

// Scenarios run only when asked for: "npm run scenarios", "npm run platform-checks" (S-033), or
// DOGGO_STACK_SCENARIOS=1 for one of them.
export const scenariosAsked = (env: NodeJS.ProcessEnv = process.env): boolean =>
  ["scenarios", "platform-checks"].includes(env.npm_lifecycle_event ?? "") || env.DOGGO_STACK_SCENARIOS === "1";

// Bash runs in Claude Code's sandbox, which keeps writes inside the fixture and needs no prompt, and nothing may run
// outside it. The person's own settings, MCP servers and claude.ai connectors are not loaded, so their hooks, rules
// and tools neither change the run nor are reachable from it.
const SETTINGS = {
  sandbox: { enabled: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false },
  disableClaudeAiConnectors: true,
};

export interface SessionOptions {
  budgetUsd: number;
  model: string;
  // Tools taken away for this session, such as every tool for a session that may only answer.
  disallowedTools?: string[];
  // The permission mode. Edits inside the project are accepted unless a check of the platform says otherwise (S-033).
  permissionMode?: string;
}

// The command line of one headless session.
export function claudeArgs(prompt: string, options: SessionOptions): string[] {
  const args = [
    "-p",
    prompt,
    "--output-format",
    "stream-json",
    "--verbose",
    "--max-budget-usd",
    options.budgetUsd.toFixed(2),
    "--model",
    options.model,
    "--permission-mode",
    options.permissionMode ?? "acceptEdits",
    "--setting-sources",
    "project,local",
    "--settings",
    JSON.stringify(SETTINGS),
    "--strict-mcp-config",
    "--mcp-config",
    JSON.stringify({ mcpServers: {} }),
    "--no-session-persistence",
  ];
  if (options.disallowedTools && options.disallowedTools.length > 0)
    args.push("--disallowedTools", options.disallowedTools.join(","));
  return args;
}

// One event of the stream, as Claude Code prints it: one JSON object a line.
export type StreamEvent = Record<string, unknown>;

export interface Session {
  events: StreamEvent[];
  // The final result event, or null when the run ended without one.
  result: StreamEvent | null;
  costUsd: number;
  turns: number | null;
  subtype: string | null;
  // What the session said last.
  answer: string;
  exitCode: number | null;
  stderr: string;
  durationMs: number;
}

export function parseStream(stdout: string): StreamEvent[] {
  const events: StreamEvent[] = [];
  for (const line of stdout.split("\n")) {
    if (!line.trim().startsWith("{")) continue;
    try {
      events.push(JSON.parse(line) as StreamEvent);
    } catch {
      // A line cut short when the process was stopped. The rest still reads.
    }
  }
  return events;
}

export function summarise(events: StreamEvent[]): Pick<Session, "result" | "costUsd" | "turns" | "subtype" | "answer"> {
  const result = [...events].reverse().find((event) => event.type === "result") ?? null;
  const number = (value: unknown) => (typeof value === "number" ? value : null);
  return {
    result,
    costUsd: number(result?.total_cost_usd) ?? 0,
    turns: number(result?.num_turns),
    subtype: typeof result?.subtype === "string" ? result.subtype : null,
    answer: typeof result?.result === "string" ? result.result : "",
  };
}

// Runs one headless session in the project, and waits for it, for at most 25 minutes.
export function runSession(root: string, prompt: string, options: SessionOptions): Session {
  const started = Date.now();
  const run = spawnSync("claude", claudeArgs(prompt, options), {
    cwd: root,
    env: { ...process.env, ENABLE_CLAUDEAI_MCP_SERVERS: "false" },
    encoding: "utf8",
    timeout: 25 * 60_000,
    maxBuffer: 512 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const events = parseStream(run.stdout ?? "");
  return {
    events,
    ...summarise(events),
    exitCode: run.status,
    stderr: run.stderr ?? "",
    durationMs: Date.now() - started,
  };
}

// ---------------------------------------------------------------- what a session did

interface Block {
  type?: string;
  name?: string;
  input?: Record<string, unknown>;
  content?: unknown;
  text?: string;
}

const blocks = (event: StreamEvent): Block[] => {
  const message = event.message as { content?: unknown } | undefined;
  return Array.isArray(message?.content) ? (message.content as Block[]) : [];
};

// Every tool call the session made, its subagents' included.
export const toolCalls = (events: StreamEvent[]): Block[] =>
  events
    .filter((event) => event.type === "assistant")
    .flatMap(blocks)
    .filter((block) => block.type === "tool_use");

// The text of every tool result the session saw.
export function toolResults(events: StreamEvent[]): string[] {
  const text = (content: unknown): string =>
    typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((part) => (typeof part?.text === "string" ? part.text : "")).join("\n")
        : "";
  return events
    .filter((event) => event.type === "user")
    .flatMap(blocks)
    .filter((block) => block.type === "tool_result")
    .map((block) => text(block.content));
}

// The subagents the session started, by type.
export const subagentsStarted = (events: StreamEvent[]): string[] =>
  toolCalls(events)
    .filter((call) => call.name === "Task" || call.name === "Agent")
    .map((call) => String(call.input?.subagent_type ?? ""));

// ---------------------------------------------------------------- the record of a run

export const RESULTS_DIR = fileURLToPath(new URL("../../scenario-results/", import.meta.url));

export interface RunRecord {
  scenario: string;
  title: string;
  passed: boolean;
  // Each check that failed, in words.
  failures: string[];
  sessions: Session[];
  agentVersion: string | null;
  model: string;
  project: string;
  // What the run saw, beside whether it passed, such as how many times the gate ran.
  observations?: Record<string, unknown>;
}

// Writes the run's record, for the release notes, and each session's events beside it. Returns the record's path.
export function recordRun(run: RunRecord, dir = RESULTS_DIR, now = new Date()): string {
  mkdirSync(dir, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  const name = `${stamp}-${run.scenario}`;
  const costUsd = run.sessions.reduce((sum, session) => sum + session.costUsd, 0);
  const record = {
    schema: 1,
    scenario: run.scenario,
    title: run.title,
    at: now.toISOString(),
    result: run.passed ? "pass" : "fail",
    failures: run.failures,
    costUsd: Math.round(costUsd * 10_000) / 10_000,
    budgetUsd: SCENARIO_BUDGET_USD,
    agent: "Claude Code",
    agentVersion: run.agentVersion,
    model: run.model,
    models: [...new Set(run.sessions.flatMap((session) => Object.keys((session.result?.modelUsage as object) ?? {})))],
    doggoStack: version(),
    sessions: run.sessions.map((session, index) => ({
      events: `${name}.${index + 1}.jsonl`,
      subtype: session.subtype,
      exitCode: session.exitCode,
      turns: session.turns,
      costUsd: session.costUsd,
      durationMs: session.durationMs,
    })),
    project: run.project,
    ...(run.observations ? { observations: run.observations } : {}),
  };
  run.sessions.forEach((session, index) => {
    const lines = session.events.map((event) => JSON.stringify(event));
    writeFileSync(join(dir, `${name}.${index + 1}.jsonl`), `${lines.join("\n")}\n`);
  });
  const path = join(dir, `${name}.json`);
  writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);
  return path;
}
