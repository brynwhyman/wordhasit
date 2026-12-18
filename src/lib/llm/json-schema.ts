import { z } from "zod";

type Json = { [k: string]: unknown };

/**
 * Structured outputs need every object closed (additionalProperties: false)
 * with all properties required. Zod's JSON Schema output is close; this
 * tightens it and strips keywords the API doesn't need.
 */
export function strictJsonSchema(schema: z.ZodType): Json {
  const raw = z.toJSONSchema(schema, { target: "draft-2020-12" }) as Json;
  delete raw.$schema;
  return tighten(raw) as Json;
}

function tighten(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(tighten);
  if (!node || typeof node !== "object") return node;
  const out: Json = {};
  for (const [k, v] of Object.entries(node as Json)) out[k] = tighten(v);
  if (out.type === "object" && out.properties && typeof out.properties === "object") {
    out.additionalProperties = false;
    out.required = Object.keys(out.properties as Json);
  }
  // Length and size hints are enforced by our zod parse instead.
  for (const k of ["minLength", "maxLength", "minItems", "maxItems", "pattern", "format"]) delete out[k];
  return out;
}
