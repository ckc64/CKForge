// The record a run leaves (S-037, TD-35 item 7, TD-51 item 8): its mode and goal, when it was armed and when it
// ended, how it ended and why, the stories it closed, what it used of each limit and the assumptions it took.
//
// It is one file in .doggo-stack/local/, for a person to read after the run. It is written when the run ends, and
// again when the loop is disarmed, and the next arming removes it. While a run goes on, its state is the loop's
// record, and this one is not read by anything that decides. This module builds the record and reads it, and writes
// nothing itself.
import { type LoopSettings, type RunMode, readConfig } from "./config.ts";
import { Damaged, isObject, isTimestamp, LOCAL_DIR, onlyKeys, readRecord, recordText, STORY_ID } from "./evidence.ts";
import type { FileChange } from "./fsx.ts";
import { readLedger } from "./ledger.ts";
import { changedCount, type EndName, fixesUsed, type Loop, type LoopGoal } from "./loop.ts";
import { loopAssumptions } from "./story.ts";

export const RUN_PATH = `${LOCAL_DIR}/run.json`;

// How a run ended, in the four words of the goal loop (ARCHITECTURE section 6, TD-50 item 30).
export const EXITS = ["Done", "Blocked", "Waiting", "Budget"] as const;
export type Exit = (typeof EXITS)[number];

// The end a run's record gives for each way the CLI ends a run: the goal met is Done, a limit of the run is Budget,
// and a limit that says the story went wrong blocks it.
export function exitOf(why: EndName): Exit {
  if (why === "goal") return "Done";
  return why === "minutes" || why === "stories" ? "Budget" : "Blocked";
}

// One limit of the run, by its setting, with how much the run used and how much was allowed. For a limit counted
// for each story, the use is the most that one story used.
export interface LimitUse {
  setting: string;
  used: number;
  allowed: number;
}

export interface RunRecord {
  mode: RunMode;
  goal: LoopGoal;
  armedAt: string;
  endedAt: string;
  // When the loop was disarmed, or null while it is still armed.
  disarmedAt: string | null;
  exit: Exit;
  why: string;
  done: string[];
  limits: LimitUse[];
  // Each assumption with the story whose notes hold it.
  assumptions: { story: string; text: string }[];
}

export type RunRead = { state: "none" } | { state: "unreadable"; why: string } | { state: "ok"; run: RunRecord };

// What the run used of each limit, up to `endedMs`. `files` is the content then, for the files changed on the story
// the run is on. It is null when that is not known, and the story's count is then left out.
export function limitUse(
  loop: Loop,
  settings: LoopSettings,
  endedMs: number,
  files: Map<string, string> | null,
): LimitUse[] {
  const changed = loop.base && files ? changedCount(loop.base, files) : 0;
  return [
    {
      setting: "loop.maxMinutes",
      used: Math.max(0, Math.floor((endedMs - Date.parse(loop.armedAt)) / 60_000)),
      allowed: settings.maxMinutes,
    },
    { setting: "loop.maxStoriesPerRun", used: loop.done.length, allowed: settings.maxStoriesPerRun },
    {
      setting: "loop.maxGateRuns",
      used: Math.max(loop.most.gateRuns, loop.gateRuns),
      allowed: settings.maxGateRuns,
    },
    {
      setting: "loop.maxFixAttempts",
      used: Math.max(loop.most.fixAttempts, fixesUsed(loop.failing)),
      allowed: settings.maxFixAttempts,
    },
    {
      setting: "loop.maxChangedFiles",
      used: Math.max(loop.most.changedFiles, changed),
      allowed: settings.maxChangedFiles,
    },
  ];
}

// The stories the run worked on: those it closed, then the one it was on.
export const workedOn = (loop: Loop) => [
  ...loop.done,
  ...(loop.story && !loop.done.includes(loop.story) ? [loop.story] : []),
];

// How a run ended, when, and why.
export interface RunEnd {
  exit: Exit;
  why: string;
  at: string;
}

// The record of a run that ended as `end` says. `files` is the content at the end, when it is known.
export function runRecord(
  root: string,
  loop: Loop,
  end: RunEnd,
  disarmedAt: string | null,
  files: Map<string, string> | null,
): RunRecord {
  const texts = new Map(readLedger(root).stories.map((file) => [file.story.id, file.text]));
  return {
    mode: loop.mode,
    goal: loop.goal,
    armedAt: loop.armedAt,
    endedAt: end.at,
    disarmedAt,
    exit: end.exit,
    why: end.why,
    done: loop.done,
    limits: limitUse(loop, readConfig(root).loop, Date.parse(end.at), files),
    assumptions: workedOn(loop).flatMap((story) =>
      loopAssumptions(texts.get(story) ?? "").map((text) => ({ story, text })),
    ),
  };
}

// The change that records the run, for the caller's transaction.
export function runChange(run: RunRecord): FileChange {
  return {
    path: RUN_PATH,
    content: recordText({
      mode: run.mode,
      goal: run.goal,
      armedAt: run.armedAt,
      endedAt: run.endedAt,
      disarmedAt: run.disarmedAt,
      exit: run.exit,
      why: run.why,
      done: run.done,
      limits: run.limits.map((limit) => ({ setting: limit.setting, used: limit.used, allowed: limit.allowed })),
      assumptions: run.assumptions.map((assumption) => ({ story: assumption.story, text: assumption.text })),
    }),
  };
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;

// Reads the last run's record. Never throws for what is on disk: a record that cannot be used says why.
export function readRun(root: string): RunRead {
  const read = readRecord(root, RUN_PATH, (data): RunRecord => {
    onlyKeys(data, [
      "schema",
      "mode",
      "goal",
      "armedAt",
      "endedAt",
      "disarmedAt",
      "exit",
      "why",
      "done",
      "limits",
      "assumptions",
    ]);
    if (data.mode !== "hitl" && data.mode !== "unattended") throw new Damaged("its mode is not hitl or unattended");
    if (!isObject(data.goal)) throw new Damaged("its goal is not a record");
    if (!isTimestamp(data.armedAt) || !isTimestamp(data.endedAt)) throw new Damaged("its times are not ISO timestamps");
    if (data.disarmedAt !== null && !isTimestamp(data.disarmedAt))
      throw new Damaged("when it was disarmed is not an ISO timestamp");
    if (!EXITS.includes(data.exit as Exit)) throw new Damaged("its end is not Done, Blocked, Waiting or Budget");
    if (!isText(data.why)) throw new Damaged("it gives no reason for its end");
    if (!Array.isArray(data.done) || !data.done.every((id) => typeof id === "string" && STORY_ID.test(id)))
      throw new Damaged("its stories Done are not story ids");
    if (
      !Array.isArray(data.limits) ||
      !data.limits.every(
        (limit) => isObject(limit) && isText(limit.setting) && isCount(limit.used) && isCount(limit.allowed),
      )
    )
      throw new Damaged("its limits are not settings with what was used and allowed");
    if (
      !Array.isArray(data.assumptions) ||
      !data.assumptions.every(
        (assumption) => isObject(assumption) && STORY_ID.test(String(assumption.story)) && isText(assumption.text),
      )
    )
      throw new Damaged("its assumptions do not each name a story");
    return {
      mode: data.mode,
      goal: data.goal as LoopGoal,
      armedAt: data.armedAt as string,
      endedAt: data.endedAt as string,
      disarmedAt: data.disarmedAt as string | null,
      exit: data.exit as Exit,
      why: data.why,
      done: data.done as string[],
      limits: data.limits as LimitUse[],
      assumptions: data.assumptions as RunRecord["assumptions"],
    };
  });
  if (read.state === "missing") return { state: "none" };
  return read.state === "ok" ? { state: "ok", run: read.data } : read;
}
