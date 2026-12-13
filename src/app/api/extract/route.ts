// POST /api/extract: one quote (file field "file", or text field "text") in, a validated reading out (PRD 5.4).
// The uploaded file is never stored; only the reading is cached under a hash of its bytes.
import { NextResponse, type NextRequest } from "next/server";
import { appDb } from "@/ai/db";
import { defaultClient, readQuote, type ReadFailure } from "@/ai/extract";
import { prepareFile, prepareText, type Rejected } from "@/ai/input";
import { hashIp } from "@/ai/limits";
import { limitsConfig } from "@/ai/settings";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Multipart framing adds a little to the file itself.
const FORM_OVERHEAD_BYTES = 64 * 1024;

const STATUS: Record<Rejected["reason"] | ReadFailure, number> = {
  empty: 400,
  type: 415,
  too_big: 413,
  pages: 413,
  text_long: 413,
  unreadable: 422,
  ip: 429,
  daily: 429,
  total: 503,
  build: 503,
  ended: 503,
  off: 503,
  no_key: 503,
  refusal: 422,
  truncated: 422,
  invalid: 422,
  api: 502,
};

const fail = (reason: keyof typeof STATUS) =>
  NextResponse.json({ ok: false, reason }, { status: STATUS[reason], headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  const length = Number(request.headers.get("content-length"));
  if (!Number.isFinite(length) || length <= 0) return fail("empty");
  if (length > limitsConfig.upload.maxBytes + FORM_OVERHEAD_BYTES) return fail("too_big");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("empty");
  }
  const file = form.get("file");
  const text = form.get("text");
  const prepared =
    file instanceof File
      ? await prepareFile(new Uint8Array(await file.arrayBuffer()))
      : typeof text === "string"
        ? prepareText(text)
        : ({ ok: false, reason: "empty" } as const);
  if (!prepared.ok) return fail(prepared.reason);

  const db = appDb();
  const now = new Date();
  // Traefik sets X-Real-Ip to the visitor's address (DNS is not proxied, ADR 0011). Requests without it share one allowance.
  const ip = request.headers.get("x-real-ip")?.trim() || "unknown";
  const result = await readQuote(prepared, { db, client: defaultClient(), ipHash: hashIp(db, ip, now), now });
  if (!result.ok) {
    // One line for the operator (reason and API status only, never quote text): a 400 from the API was silent before.
    if (result.detail) console.error(`extract failed: ${result.reason} ${result.detail}`);
    return fail(result.reason);
  }
  return NextResponse.json(
    { ok: true, reading: result.reading, cached: result.cached, servedBy: result.servedBy },
    { headers: { "Cache-Control": "no-store" } },
  );
}
