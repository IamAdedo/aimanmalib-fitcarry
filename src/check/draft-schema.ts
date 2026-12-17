// The buyer's form answers as JSON from the browser (Ask, Share), checked before the engine or the database sees them.
// Bounds are generous: they stop junk and huge bodies, not real quotes.
import { z } from "zod";

const count = z.number().finite().min(0).max(10_000);
const num = z.number().finite().min(0).max(1e10).nullable().optional();

const itemSchema = z.object({
  key: z.string().max(80),
  category: z.enum(["inverter", "battery", "panel", "protection", "other"]),
  qty: count.nullable(),
  unitPrice: num.transform((v) => v ?? null),
  warrantyYears: num.transform((v) => v ?? null),
  kva: num,
  watts: num,
  systemVolts: num,
  mpptMaxPvWatts: num,
  volts: num,
  ah: num,
  chemistry: z.enum(["lifepo4", "lithium", "lead_acid", "tubular", "agm", "gel"]).nullable().optional(),
  kind: z.string().max(40).nullable().optional(),
  label: z.string().max(200).optional(),
});

const loadSchema = z.object({
  id: z.string().max(80),
  qty: count,
  dayHours: z.number().min(0).max(24),
  nightHours: z.number().min(0).max(24),
  other: z.object({ name: z.string().max(80), watts: z.number().min(0).max(100_000) }).optional(),
});

export const draftSchema = z.object({
  version: z.literal(1),
  sampleId: z.string().max(20).optional(),
  realId: z.string().max(60).optional(),
  items: z.array(itemSchema).max(40),
  quoteTotal: z.number().finite().min(0).max(1e11).nullable(),
  loads: z.array(loadSchema).max(60),
  presetId: z.string().max(40).nullable(),
  cityId: z.string().max(40),
  nightHours: z.number().min(0).max(24),
  grid: z.enum(["almost_never", "some", "most_of_the_day"]),
  fuel: z.union([
    z.object({ mode: z.literal("spend"), weeklySpend: z.number().min(0).max(1e9).nullable() }),
    z.object({ mode: z.literal("generator"), generatorKva: z.number().min(0).max(1000).nullable(), hoursPerDay: z.number().min(0).max(24).nullable() }),
  ]),
});
