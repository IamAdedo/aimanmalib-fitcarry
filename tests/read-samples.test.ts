// npm run eval:samples with a fake model client: it reads each one-tap sample's document in config order, records who
// answered, and reads again on a second run instead of returning the cached reading (ADR 0029). No API call is made.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import checkConfig from "@config/check.json";
import { openDb } from "@/ai/db";
import type { ReaderClient } from "@/ai/extract";
import { readSamples } from "../eval/extract/read-samples";

const root = join(__dirname, "..");
const now = new Date("2026-12-14T10:00:00Z");
const reading = { currency: "NGN", items: [], quote_total: 1000, vat_included: null, unreadable: [] };

function fakeClient() {
  let calls = 0;
  const client: ReaderClient = {
    beta: {
      messages: {
        stream(params) {
          calls++;
          const message = {
            id: "msg_samples",
            type: "message",
            role: "assistant",
            model: `${params.model}-served`,
            content: [{ type: "text", text: JSON.stringify(reading), citations: null }],
            stop_reason: "end_turn",
            stop_sequence: null,
            stop_details: null,
            usage: { input_tokens: 2000, output_tokens: 600, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, iterations: null },
          } as unknown as Anthropic.Beta.Messages.BetaMessage;
          return { finalMessage: async () => message };
        },
      },
    },
  } as ReaderClient;
  return { client, calls: () => calls };
}

describe("readSamples", () => {
  it("reads every sample's document once per run, never from the cache", async () => {
    const fake = fakeClient();
    const db = openDb(":memory:");
    const first = await readSamples({ root, client: fake.client, db, now });
    expect(first.map((r) => r.sample)).toEqual(checkConfig.samples);
    expect(fake.calls()).toBe(checkConfig.samples.length);
    for (const r of first) {
      expect(r.servedBy).toMatch(/-served$/);
      expect(r.stopReason).toBe("end_turn");
      expect(r.usd).toBeGreaterThan(0);
      expect(r.readAt).toBe(now.toISOString());
      expect(r.documentHash).toMatch(/^[0-9a-f]{64}$/);
    }
    const second = await readSamples({ root, client: fake.client, db, now });
    expect(fake.calls()).toBe(2 * checkConfig.samples.length);
    expect(second.every((r) => r.stopReason === "end_turn")).toBe(true);
  }, 60_000);
});
