import { describe, expect, it } from "vitest";
import { z } from "zod";
import { strictJsonSchema } from "@/lib/llm/json-schema";

describe("strictJsonSchema", () => {
  it("closes objects and requires every key", () => {
    const s = strictJsonSchema(z.object({ a: z.string().min(2), b: z.array(z.object({ c: z.number() })) })) as { additionalProperties: boolean; required: string[]; properties: { a: { minLength?: number }; b: { items: { additionalProperties: boolean } } } };
    expect(s.additionalProperties).toBe(false);
    expect(s.required).toEqual(["a", "b"]);
    expect(s.properties.b.items.additionalProperties).toBe(false);
    expect(s.properties.a.minLength).toBeUndefined();
  });
});
