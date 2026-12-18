import "server-only";
import { env } from "../env";
import type { LLM } from "./types";
import { AnthropicLLM } from "./anthropic";
import { ClaudeCliLLM } from "./claude-cli";

export type { LLM } from "./types";
export { LLMError } from "./types";

let instance: LLM | null = null;

/**
 * Provider choice: LLM_PROVIDER wins if set; otherwise the API when a key is
 * present, else the local Claude CLI. Production requires the API.
 */
export function llm(): LLM {
  if (instance) return instance;
  const choice = env.llmProvider ?? (env.anthropicApiKey ? "anthropic" : "claude-cli");
  if (choice === "anthropic") {
    if (!env.anthropicApiKey) throw new Error("LLM_PROVIDER=anthropic needs ANTHROPIC_API_KEY");
    instance = new AnthropicLLM(env.anthropicApiKey, env.anthropicModel);
  } else {
    instance = new ClaudeCliLLM(env.claudeCliPath);
  }
  return instance;
}

/** Tests inject a fake. */
export function setLLMForTests(fake: LLM | null) {
  instance = fake;
}
