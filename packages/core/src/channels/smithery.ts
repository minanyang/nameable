import { defineChannel } from "../define.js";
import type { Channel } from "../types.js";

// Smithery shut down its API, accounts and namespaces on 2026-10-31 (smithery.ai/future); only its
// curated directory site remains, and nothing new can be registered there. The id stays accepted
// until the next major release, so `--only smithery` keeps working, but nothing is looked up.
export const smithery: Channel = defineChannel({
  id: "smithery",
  label: "Smithery",
  category: "agent",
  rules: () => undefined,
  async lookup() {
    return {
      status: "unknown",
      note: "Smithery shut down its API and namespaces on 2026-10-31; this channel is deprecated",
    };
  },
});
