// POST /api/ask: a question about the buyer's quote plus their answers in, an engine-grounded answer out (PRD 5.5).
// The answers are used for this one reply and not stored; only token usage and cost are logged.
import { NextResponse, type NextRequest } from "next/server";
import { askQuestion, type AskFailure } from "@/ai/ask";
import { parseAskInput, type AskInputProblem } from "@/ai/ask-input";
import { appDb } from "@/ai/db";
import { defaultClient } from "@/ai/extract";
import { hashIp } from "@/ai/limits";
import { loadCatalog } from "@/check/load-catalog";
import { defaultLocale, isLocale, siteConfig } from "@/config/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 64 * 1024;

const STATUS: Record<AskInputProblem | AskFailure | "too_big", number> = {
  empty: 400,
  invalid: 400,
  question_long: 413,
  too_big: 413,
  ip: 429,
  daily: 429,
  total: 503,
  build: 503,
  ended: 503,
  off: 503,
  no_key: 503,
  refusal: 422,
  truncated: 422,
  api: 502,
};

const fail = (reason: keyof typeof STATUS) =>
  NextResponse.json({ ok: false, reason }, { status: STATUS[reason], headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  const length = Number(request.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) return fail("too_big");
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return fail("too_big");
    body = JSON.parse(raw);
  } catch {
    return fail("empty");
  }
  const parsed = parseAskInput(body);
  if (!parsed.ok) return fail(parsed.reason);

  const db = appDb();
  const now = new Date();
  // Traefik sets X-Real-Ip (ADR 0011); requests without it share one allowance.
  const ip = request.headers.get("x-real-ip")?.trim() || "unknown";
  const cookie = request.cookies.get(siteConfig.localeCookie)?.value;
  const result = await askQuestion(parsed.input.question, parsed.input.draft, {
    db,
    client: defaultClient(),
    ipHash: hashIp(db, ip, now),
    now,
    locale: isLocale(cookie) ? cookie : defaultLocale,
    catalog: loadCatalog(),
  });
  if (!result.ok) return fail(result.reason);
  return NextResponse.json(
    { ok: true, answer: result.answer, guarded: result.guarded, change: result.change },
    { headers: { "Cache-Control": "no-store" } },
  );
}
