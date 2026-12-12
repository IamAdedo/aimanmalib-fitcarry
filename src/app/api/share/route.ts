// POST /api/share: the buyer's answers in, a read-only link /s/<id> out (PRD 5.6, ADR 0022). No AI is called.
import { NextResponse, type NextRequest } from "next/server";
import { appDb } from "@/ai/db";
import { countIp, hashIp } from "@/ai/limits";
import { limitsConfig } from "@/ai/settings";
import { cleanDraft, saveShare, underShareLimit } from "@/share/store";
import { readyForResult } from "@/check/draft";
import { defaultLocale, isLocale, siteConfig } from "@/config/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Problem = "empty" | "invalid" | "too_big" | "ip";
const STATUS: Record<Problem, number> = { empty: 400, invalid: 400, too_big: 413, ip: 429 };

const fail = (reason: Problem) => NextResponse.json({ ok: false, reason }, { status: STATUS[reason], headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  const max = limitsConfig.share.maxBodyBytes;
  const length = Number(request.headers.get("content-length"));
  if (Number.isFinite(length) && length > max) return fail("too_big");
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > max) return fail("too_big");
    body = JSON.parse(raw);
  } catch {
    return fail("empty");
  }
  const draft = cleanDraft((body as { draft?: unknown } | null)?.draft);
  if (!draft || !readyForResult(draft)) return fail("invalid");

  const db = appDb();
  const now = new Date();
  // Traefik sets X-Real-Ip (ADR 0011); requests without it share one allowance.
  const ipHash = hashIp(db, request.headers.get("x-real-ip")?.trim() || "unknown", now);
  if (!underShareLimit(db, ipHash, now)) return fail("ip");
  const cookie = request.cookies.get(siteConfig.localeCookie)?.value;
  const saved = saveShare(db, draft, isLocale(cookie) ? cookie : defaultLocale, now);
  countIp(db, ipHash, "share", now);
  return NextResponse.json({ ok: true, path: `/s/${saved.id}`, expiresAt: saved.expiresAt }, { headers: { "Cache-Control": "no-store" } });
}
