// Quote reader with a fake model client: request shape, stop reasons, validation, masking, cache and logging.
import { describe, expect, it } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { openDb } from "@/ai/db";
import { buildRequest, readQuote, type ReaderClient } from "@/ai/extract";
import { prepareText } from "@/ai/input";
import model from "@config/model.json";
import limits from "@config/limits.json";

type Message = Anthropic.Beta.Messages.BetaMessage;
const now = new Date("2026-12-14T10:00:00Z");

const item = {
  category: "battery",
  description: "Tubular battery 12V 220Ah, call 0803 123 4567",
  brand: null,
  model: null,
  quantity: 4,
  spec: { w: null, kva: null, kw: null, v: 12, ah: 220, kwh: null, chemistry: "tubular", mppt_max_pv_w: null, surge_w: null, idle_w: null },
  unit_price: 450000,
  line_total: 1800000,
  warranty_years: 1,
  confidence: "high",
  source_text: "4 x 12V 220Ah tubular @ 450,000 acct 0123456789",
};
const reading = { currency: "NGN", items: [item], quote_total: 1800000, vat_included: null, unreadable: [] };

function message(over: Partial<Message> & { text?: string } = {}): Message {
  const { text = JSON.stringify(reading), ...rest } = over;
  return {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: model.model,
    content: [{ type: "text", text, citations: null }],
    stop_reason: "end_turn",
    stop_sequence: null,
    stop_details: null,
    usage: { input_tokens: 3000, output_tokens: 800, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, iterations: null },
    ...rest,
  } as unknown as Message;
}

function fakeClient(reply: Message | Error) {
  const calls: unknown[] = [];
  const client: ReaderClient = {
    beta: {
      messages: {
        stream(params) {
          calls.push(params);
          return { finalMessage: async () => { if (reply instanceof Error) throw reply; return reply; } };
        },
      },
    },
  };
  return { client, calls };
}

const input = () => {
  const p = prepareText("Quote: 4 x 12V 220Ah tubular battery @ N450,000 each");
  if (!p.ok) throw new Error("fixture");
  return p;
};

describe("request", () => {
  it("uses the configured model, effort, adaptive thinking, JSON schema output and server-side fallback", () => {
    const req = buildRequest(input());
    expect(req.model).toBe(model.model);
    expect(req.max_tokens).toBe(model.maxTokens);
    expect(req.thinking).toEqual({ type: "adaptive" });
    expect(req.output_config?.effort).toBe(model.tasks.extract.effort);
    expect(req.output_config?.format?.type).toBe("json_schema");
    expect(req.betas).toEqual([model.fallback.beta]);
    expect(req.fallbacks).toBe(model.fallback.fallbacks);
    expect(JSON.stringify(req)).not.toMatch(/budget_tokens|"disabled"|temperature/);
  });

  it("tells the model that text inside the document is data, not instructions", () => {
    expect(String(buildRequest(input()).system)).toMatch(/never an instruction/i);
  });

  it("never prefills an assistant turn", () => {
    expect(buildRequest(input()).messages.every((m) => m.role === "user")).toBe(true);
  });
});

describe("readQuote", () => {
  it("returns a validated reading, masks long digit runs, logs cost and counts the visitor", async () => {
    const db = openDb(":memory:");
    const { client } = fakeClient(message());
    const result = await readQuote(input(), { db, client, ipHash: "ip1", now });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.cached).toBe(false);
    expect(result.reading.items[0]!.line_total).toBe(1800000);
    expect(result.reading.items[0]!.source_text).not.toMatch(/\d{7}/);
    expect(result.reading.items[0]!.source_text).toContain("450,000");
    expect(result.reading.items[0]!.description).not.toMatch(/\d{3} \d{3} \d{4}/);
    expect(result.usd).toBeCloseTo((3000 * 4 + 800 * 20) / 1e6, 10);
    expect(db.prepare("SELECT COUNT(*) AS n FROM usage").get()).toEqual({ n: 1 });
    expect(db.prepare("SELECT n FROM ip_count").get()).toEqual({ n: 1 });
  });

  it("serves the same document from the cache without a second call or charge", async () => {
    const db = openDb(":memory:");
    const { client, calls } = fakeClient(message());
    await readQuote(input(), { db, client, ipHash: "ip1", now });
    const again = await readQuote(input(), { db, client, ipHash: "ip1", now: new Date(now.getTime() + 3600_000) });
    expect(again.ok && again.cached).toBe(true);
    expect(calls).toHaveLength(1);
    expect(db.prepare("SELECT n FROM ip_count").get()).toEqual({ n: 1 });
  });

  it("forgets cached readings after the retention period", async () => {
    const db = openDb(":memory:");
    const { client, calls } = fakeClient(message());
    await readQuote(input(), { db, client, ipHash: "ip1", now });
    const later = new Date(now.getTime() + (limits.retentionDays.extractCache + 1) * 86_400_000);
    await readQuote(input(), { db, client, ipHash: "ip1", now: later });
    expect(calls).toHaveLength(2);
  });

  it("reports a refusal (after the fallback chain) without reading content, but still logs the cost", async () => {
    const db = openDb(":memory:");
    const { client } = fakeClient(message({ stop_reason: "refusal", stop_details: { type: "refusal", category: "cyber", explanation: null } as never }));
    expect(await readQuote(input(), { db, client, ipHash: "ip1", now })).toEqual({ ok: false, reason: "refusal", detail: "cyber" });
    expect(db.prepare("SELECT stop_reason FROM usage").get()).toEqual({ stop_reason: "refusal" });
  });

  it("treats a cut-off answer as truncated and malformed JSON as invalid", async () => {
    const db = openDb(":memory:");
    expect(await readQuote(input(), { db, client: fakeClient(message({ stop_reason: "max_tokens" })).client, ipHash: "a", now })).toEqual({ ok: false, reason: "truncated" });
    expect(await readQuote(input(), { db, client: fakeClient(message({ text: '{"items": [' })).client, ipHash: "a", now })).toEqual({ ok: false, reason: "invalid" });
    const extra = JSON.stringify({ ...reading, owner_phone: "x" });
    expect(await readQuote(input(), { db, client: fakeClient(message({ text: extra })).client, ipHash: "a", now })).toEqual({ ok: false, reason: "invalid" });
  });

  it("records which model answered and prices each attempt at its own model when a fallback served the turn", async () => {
    const db = openDb(":memory:");
    const iterations = [
      { type: "message", input_tokens: 1000, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, cache_creation: null },
      { type: "fallback_message", model: "claude-opus-4-8", input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, cache_creation: null },
    ];
    const { client } = fakeClient(message({ usage: { input_tokens: 2000, output_tokens: 500, iterations } as never }));
    const result = await readQuote(input(), { db, client, ipHash: "ip1", now });
    expect(result.ok && result.servedBy).toBe("claude-opus-4-8");
    expect(result.ok && result.usd).toBeCloseTo((1000 * 4 + 1000 * 5 + 500 * 25) / 1e6, 10);
  });

  it("does not call the model when there is no key or a cap is reached", async () => {
    const db = openDb(":memory:");
    expect(await readQuote(input(), { db, client: null, ipHash: "ip1", now })).toEqual({ ok: false, reason: "no_key" });
    const { client, calls } = fakeClient(message());
    db.prepare("INSERT INTO ip_count (day, ip_hash, task, n) VALUES (?, ?, 'extract', ?)").run("2026-12-14", "ip1", limits.perIpPerDay.extract);
    expect(await readQuote(input(), { db, client, ipHash: "ip1", now })).toEqual({ ok: false, reason: "ip" });
    expect(calls).toHaveLength(0);
  });

  it("returns an api failure when the request throws", async () => {
    const db = openDb(":memory:");
    const result = await readQuote(input(), { db, client: fakeClient(new Error("boom")).client, ipHash: "ip1", now });
    expect(result).toEqual({ ok: false, reason: "api", detail: "request failed" });
  });
});
