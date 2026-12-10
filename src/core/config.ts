// The project's own settings, in .ckforge/config.json. S-011 checks the whole file against a strict schema.
// Until then only the workspace folder is read from it.
import { CONFIG_PATH } from "./bundle.ts";
import { pathProblem, readProjectFile } from "./fsx.ts";

// Where CKForge keeps the project's stories and other records, unless the config names another folder.
export const DEFAULT_WORKSPACE = "docs";

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function readWorkspace(root: string): string {
  const file = readProjectFile(root, CONFIG_PATH);
  if (!file) return DEFAULT_WORKSPACE;
  let data: unknown;
  try {
    data = JSON.parse(file.content.toString("utf8").replace(/^﻿/, ""));
  } catch (error) {
    throw new ConfigError(`${CONFIG_PATH} is not valid JSON: ${(error as Error).message}. Fix it, then try again.`);
  }
  const paths = isObject(data) ? data.paths : undefined;
  const workspace = isObject(paths) ? paths.workspace : undefined;
  if (workspace === undefined) return DEFAULT_WORKSPACE;
  const problem = pathProblem(workspace);
  if (problem)
    throw new ConfigError(`"paths.workspace" in ${CONFIG_PATH} cannot be used: ${problem}. Fix it, then try again.`);
  return workspace as string;
}
