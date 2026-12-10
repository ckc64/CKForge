// `doggo-stack hook <agent> <event>`: what the hook entries that DOGGO Stack installs call.
// Hooks fail open (TD-02): whatever happens here, the agent's session goes on. So this never fails and never throws.
import { adapters } from "../adapters.ts";
import { EXIT, type Io } from "../io.ts";

export function hook(args: string[], _io: Io): number {
  try {
    const [agent = "", agentEvent = ""] = args;
    const event = adapters.find((adapter) => adapter.id === agent)?.translate(agentEvent) ?? null;
    // Nothing listens yet. The real hook logic arrives with the loop (M3a).
    void event;
  } catch {
    // Fail open.
  }
  return EXIT.ok;
}
