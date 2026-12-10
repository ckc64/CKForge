// The one place where adapters are wired in. Core never imports them (TD-40): it is handed this list.
import { claudeCode } from "../adapters/claude-code/index.ts";
import type { Adapter } from "../core/adapter.ts";

export const adapters: Adapter[] = [claudeCode];
