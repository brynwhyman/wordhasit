import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { JsonRequest, LLM } from "./types";
import { LLMError } from "./types";
import { strictJsonSchema } from "./json-schema";

/**
 * Claude API provider. Uses structured outputs so every response is JSON that
 * matches the task's schema, and server-side refusal fallbacks so a rare
 * false-positive safety decline (wedding stories do mention exes and
 * hangovers) is retried on a fallback model inside the same call.
 * The API does not train on inputs, which the privacy page promises.
 */
export class AnthropicLLM implements LLM {
  readonly name = "anthropic";
  private client: Anthropic;
  constructor(apiKey: string, private model: string) {
    this.client = new Anthropic({ apiKey, timeout: 180_000, maxRetries: 2 });
  }

  async json<T>(req: JsonRequest<T>): Promise<T> {
    const stream = this.client.beta.messages.stream({
      model: this.model,
      max_tokens: req.maxTokens ?? 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: req.system,
      output_config: {
        effort: req.effort ?? "medium",
        format: { type: "json_schema", schema: strictJsonSchema(req.schema) },
      },
      messages: [{ role: "user", content: req.prompt }],
    });
    let message;
    try {
      message = await stream.finalMessage();
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) throw new LLMError("The writing service is busy. Please try again in a minute.", "unavailable");
      if (err instanceof Anthropic.APIConnectionTimeoutError) throw new LLMError("The writing service timed out.", "timeout");
      if (err instanceof Anthropic.APIError) throw new LLMError(`Claude API error ${err.status}: ${err.message}`, "unavailable");
      throw err;
    }
    if (message.stop_reason === "refusal") {
      throw new LLMError("The model declined this request.", "refusal");
    }
    const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new LLMError(`[${req.task}] response was not JSON (stop_reason ${message.stop_reason})`, "invalid_output");
    }
    const result = req.schema.safeParse(parsed);
    if (!result.success) throw new LLMError(`[${req.task}] response did not match schema: ${result.error.message}`, "invalid_output");
    return result.data;
  }
}
