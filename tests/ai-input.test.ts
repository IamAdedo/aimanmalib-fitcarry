// Upload checks: real type from bytes, size, PDF pages, text length, image normalisation; digit masking; schema parity.
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { prepareFile, prepareText, sniffType } from "@/ai/input";
import { maskLongDigits } from "@/ai/mask";
import { parseReading, readingSchema } from "@/ai/reading";
import limits from "@config/limits.json";
import extractSchema from "@config/extract-schema.json";

async function pdf(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200, 200]);
  return doc.save();
}

describe("file checks", () => {
  it("detects types from bytes, not names", async () => {
    const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#fff" } }).png().toBuffer();
    expect(sniffType(png)).toBe("image/png");
    expect(sniffType(await pdf(1))).toBe("application/pdf");
    expect(sniffType(new TextEncoder().encode("<html>not a pdf</html>"))).toBeNull();
  });

  it("rejects empty, oversized and unknown files", async () => {
    expect(await prepareFile(new Uint8Array())).toEqual({ ok: false, reason: "empty" });
    expect(await prepareFile(new Uint8Array(limits.upload.maxBytes + 1))).toEqual({ ok: false, reason: "too_big" });
    expect(await prepareFile(new TextEncoder().encode("MZ\x90\x00 executable"))).toEqual({ ok: false, reason: "type" });
  });

  it("accepts a PDF up to the page limit and rejects one past it", async () => {
    const ok = await prepareFile(await pdf(limits.upload.maxPdfPages));
    expect(ok.ok && ok.kind).toBe("pdf");
    expect(await prepareFile(await pdf(limits.upload.maxPdfPages + 1))).toEqual({ ok: false, reason: "pages" });
  });

  it("rejects a file that claims to be a PDF but cannot be parsed", async () => {
    expect(await prepareFile(new TextEncoder().encode("%PDF-1.7 broken"))).toEqual({ ok: false, reason: "unreadable" });
  });

  it("re-encodes photos to JPEG within the configured long edge", async () => {
    const big = await sharp({ create: { width: limits.upload.maxImagePx + 900, height: 1000, channels: 4, background: "#ccc" } }).png().toBuffer();
    const out = await prepareFile(big);
    expect(out.ok).toBe(true);
    if (!out.ok || out.block.type !== "image") return;
    expect(out.block.source.media_type).toBe("image/jpeg");
    const meta = await sharp(Buffer.from(out.block.source.data, "base64")).metadata();
    expect(meta.format).toBe("jpeg");
    expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBe(limits.upload.maxImagePx);
  });

  it("limits pasted text and hashes the same text the same way", () => {
    expect(prepareText("x".repeat(limits.upload.maxTextChars + 1))).toEqual({ ok: false, reason: "text_long" });
    expect(prepareText("   ")).toEqual({ ok: false, reason: "empty" });
    const a = prepareText("5kVA inverter\r\n");
    const b = prepareText("5kVA inverter");
    expect(a.ok && b.ok && a.hash === b.hash).toBe(true);
  });
});

describe("digit masking", () => {
  const n = limits.maskDigitsAtLeast;
  it("hides phone and account numbers but keeps prices with separators and short numbers", () => {
    expect(maskLongDigits("Call 08031234567", n)).toBe("Call •••••••••••");
    expect(maskLongDigits("+234 803 123 4567", n)).not.toMatch(/\d{3}/);
    expect(maskLongDigits("Acct: 0123-456-789", n)).not.toMatch(/\d/);
    expect(maskLongDigits("N1,250,000 for 5kVA 48V", n)).toBe("N1,250,000 for 5kVA 48V");
    expect(maskLongDigits("123456", n)).toBe("123456");
  });
});

describe("reading schema", () => {
  const props = extractSchema.schema.properties;
  it("matches the JSON schema sent to the model, field for field", () => {
    expect(Object.keys(readingSchema.shape).sort()).toEqual([...extractSchema.schema.required].sort());
    const item = readingSchema.shape.items.element;
    expect(Object.keys(item.shape).sort()).toEqual([...props.items.items.required].sort());
    expect(Object.keys(item.shape.spec.shape).sort()).toEqual(Object.keys(props.items.items.properties.spec.properties).sort());
  });

  // The API refuses a structured-output schema with more than 16 nullable or union-typed fields (HTTP 400 on every read).
  it("stays within the API limit of 16 union-typed fields", () => {
    let unions = 0;
    const walk = (node: unknown): void => {
      if (!node || typeof node !== "object") return;
      const n = node as Record<string, unknown>;
      if (Array.isArray(n.type) || Array.isArray(n.anyOf)) unions++;
      for (const value of Object.values(n)) walk(value);
    };
    walk(extractSchema.schema);
    expect(unions).toBeGreaterThan(0);
    expect(unions).toBeLessThanOrEqual(16);
  });

  it("reads an empty brand, model or currency as null, and still takes an explicit null", () => {
    const line = { category: "panel", description: "550W panel", brand: "", model: "  ", quantity: 2, unit_price: 120000, line_total: 240000,
      spec: { w: 550, kva: null, kw: null, v: null, ah: null, kwh: null, chemistry: null, mppt_max_pv_w: null, surge_w: null, idle_w: null },
      warranty_years: null, confidence: "high", source_text: "2 x 550W panel" };
    const reading = (over: object, currency: string | null) =>
      JSON.stringify({ currency, items: [{ ...line, ...over }], quote_total: null, vat_included: null, unreadable: [] });
    const empty = parseReading(reading({}, ""));
    expect(empty?.currency).toBeNull();
    expect(empty?.items[0]).toMatchObject({ brand: null, model: null });
    expect(parseReading(reading({ brand: "Felicity", model: null }, "NGN"))?.items[0]).toMatchObject({ brand: "Felicity", model: null });
    expect(parseReading(reading({ spec: { w: 550 } }, "NGN"))).toBeNull();
  });

  it("has no field for personal data", () => {
    expect(JSON.stringify(extractSchema.schema)).not.toMatch(/phone|email|address|customer|name"/i);
  });
});
