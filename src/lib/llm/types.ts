import type { z } from "zod";

export type Effort = "low" | "medium" | "high";

export type JsonRequest<T> = {
  /** Short label for logs, e.g. "draft" or "tidy". */
  task: string;
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  effort?: Effort;
  maxTokens?: number;
};

/** The only surface the rest of the app sees. Swap providers without touching callers. */
export interface LLM {
  readonly name: string;
  json<T>(req: JsonRequest<T>): Promise<T>;
}

export class LLMError extends Error {
  constructor(message: string, readonly kind: "refusal" | "invalid_output" | "unavailable" | "timeout") {
    super(message);
  }
}
