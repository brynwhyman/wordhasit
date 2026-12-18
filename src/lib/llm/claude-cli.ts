import "server-only";
import { spawn } from "node:child_process";
import os from "node:os";
import type { JsonRequest, LLM } from "./types";
import { LLMError } from "./types";
import { strictJsonSchema } from "./json-schema";

/**
 * Local-development provider that shells out to the Claude Code CLI in print
 * mode with structured output. No API key needed if the CLI is signed in.
 * Not for production: one process per request, and it runs on the server box.
 */
export class ClaudeCliLLM implements LLM {
  readonly name = "claude-cli";
  constructor(private bin: string, private model?: string) {}

  json<T>(req: JsonRequest<T>): Promise<T> {
    const args = [
      "-p",
      "--output-format", "json",
      "--system-prompt", req.system,
      "--json-schema", JSON.stringify(strictJsonSchema(req.schema)),
      "--tools", "",
      "--no-session-persistence",
    ];
    if (this.model) args.push("--model", this.model);
    return new Promise<T>((resolve, reject) => {
      // Run outside the repo so no project CLAUDE.md or settings leak into the prompt.
      const child = spawn(this.bin, args, { cwd: os.tmpdir(), env: process.env, stdio: ["pipe", "pipe", "pipe"] });
      let out = "";
      let errOut = "";
      const timer = setTimeout(() => {
        child.kill("SIGTERM");
        reject(new LLMError(`[${req.task}] Claude CLI timed out`, "timeout"));
      }, 300_000);
      child.stdout.on("data", (d) => (out += d));
      child.stderr.on("data", (d) => (errOut += d));
      child.on("error", (e) => {
        clearTimeout(timer);
        reject(new LLMError(`Claude CLI could not start (${e.message}). Install it or set ANTHROPIC_API_KEY.`, "unavailable"));
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        try {
          const envelope = JSON.parse(out) as { is_error?: boolean; result?: string; structured_output?: unknown };
          if (envelope.is_error) return reject(new LLMError(`[${req.task}] Claude CLI error: ${envelope.result ?? errOut}`, "unavailable"));
          const raw = envelope.structured_output ?? JSON.parse(envelope.result ?? "null");
          const parsed = req.schema.safeParse(raw);
          if (!parsed.success) return reject(new LLMError(`[${req.task}] CLI output did not match schema: ${parsed.error.message}`, "invalid_output"));
          resolve(parsed.data);
        } catch {
          reject(new LLMError(`[${req.task}] Claude CLI exited ${code}: ${(errOut || out).slice(0, 500)}`, "unavailable"));
        }
      });
      child.stdin.end(req.prompt);
    });
  }
}
