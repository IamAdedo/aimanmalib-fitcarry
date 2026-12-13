// The quote reading returned by the model (config/extract-schema.json), validated again with zod (ADR 0004).
// Enum lists are read from the JSON schema in config so the two can never drift.
import { z } from "zod";
import extractSchema from "@config/extract-schema.json";

type EnumNode = { enum: string[] };
const root = extractSchema.schema.properties;
const itemProps = root.items.items.properties;
const categories = (itemProps.category as EnumNode).enum as [string, ...string[]];
const confidences = (itemProps.confidence as EnumNode).enum as [string, ...string[]];
const chemistries = (itemProps.spec.properties.chemistry as EnumNode).enum as [string, ...string[]];

const num = z.number().finite().nullable();
const str = z.string().nullable();
// Inside spec the model leaves out what is not written (config/extract-schema.json); the reading keeps a null for it.
const specNum = z.number().finite().nullish().transform((v) => v ?? null);

export const specSchema = z.strictObject({
  w: specNum,
  kva: specNum,
  kw: specNum,
  v: specNum,
  ah: specNum,
  kwh: specNum,
  chemistry: z.enum(chemistries).nullish().transform((v) => v ?? null),
  mppt_max_pv_w: specNum,
  surge_w: specNum,
  idle_w: specNum,
});

export const readItemSchema = z.strictObject({
  category: z.enum(categories),
  description: z.string(),
  brand: str,
  model: str,
  quantity: num,
  spec: specSchema,
  unit_price: num,
  line_total: num,
  warranty_years: num,
  confidence: z.enum(confidences),
  source_text: z.string(),
});

export const readingSchema = z.strictObject({
  currency: str,
  items: z.array(readItemSchema),
  quote_total: num,
  vat_included: z.boolean().nullable(),
  unreadable: z.array(z.string()),
});

export type Reading = z.infer<typeof readingSchema>;
export type ReadItem = z.infer<typeof readItemSchema>;

/** Parses the model's JSON text; returns null when it is not valid JSON or does not match the schema. */
export function parseReading(text: string): Reading | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = readingSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
