// POST /api/extract without a key: input checks answer first, a valid quote reports the reader as unavailable.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import limits from "@config/limits.json";

let dir = "";
let POST: (req: NextRequest) => Promise<Response>;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "fitcarry-route-"));
  process.env.FITCARRY_DB = join(dir, "test.db");
  delete process.env.ANTHROPIC_API_KEY;
  ({ POST } = await import("@/app/api/extract/route"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

async function post(form: FormData, headers: Record<string, string> = {}) {
  const body = new Request("http://x", { method: "POST", body: form });
  const bytes = await body.arrayBuffer();
  const req = new NextRequest("http://localhost/api/extract", {
    method: "POST",
    body: bytes,
    headers: { "content-type": body.headers.get("content-type")!, "content-length": String(bytes.byteLength), ...headers },
  });
  const res = await POST(req);
  return { status: res.status, json: (await res.json()) as { ok: boolean; reason?: string } };
}

describe("POST /api/extract", () => {
  it("rejects a request with no file and no text", async () => {
    expect(await post(new FormData())).toEqual({ status: 400, json: { ok: false, reason: "empty" } });
  });

  it("rejects a file whose bytes are not an image or PDF, whatever its name", async () => {
    const form = new FormData();
    form.set("file", new File([new TextEncoder().encode("<script>")], "quote.pdf", { type: "application/pdf" }));
    expect(await post(form)).toEqual({ status: 415, json: { ok: false, reason: "type" } });
  });

  it("rejects text over the limit", async () => {
    const form = new FormData();
    form.set("text", "x".repeat(limits.upload.maxTextChars + 1));
    expect((await post(form)).json.reason).toBe("text_long");
  });

  it("refuses a body larger than the upload limit before reading it", async () => {
    const req = new NextRequest("http://localhost/api/extract", {
      method: "POST",
      body: "x",
      headers: { "content-length": String(limits.upload.maxBytes * 2) },
    });
    expect((await POST(req)).status).toBe(413);
  });

  it("reports the reader as unavailable when no key is configured", async () => {
    const form = new FormData();
    form.set("text", "1 x 5kVA 48V hybrid inverter N1,250,000");
    const res = await post(form, { "x-real-ip": "203.0.113.7" });
    expect(res).toEqual({ status: 503, json: { ok: false, reason: "no_key" } });
  });
});
