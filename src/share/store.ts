// Server only. Share links (PRD 5.6, ADR 0022): a cleaned copy of the buyer's answers under a random id, kept for
// config/limits.json retentionDays.share days. The result is not stored; every view runs the same engine again.
import { randomInt } from "node:crypto";
import type { Draft } from "@/check/draft";
import { draftSchema } from "@/check/draft-schema";
import { limitsConfig } from "@/ai/settings";
import { maskLongDigits } from "@/ai/mask";
import { utcDay, type Task } from "@/ai/limits";
import type { Db } from "@/ai/db";
import { defaultLocale, isLocale, type Locale } from "@/config/site";

export interface SharedCheck {
  id: string;
  draft: Draft;
  locale: Locale;
  createdAt: string;
  expiresAt: string;
}

const ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const DAY_MS = 86_400_000;
const TASK: Task = "share";

export const shareIdPattern = (chars = limitsConfig.share.idChars) => new RegExp(`^[${ALPHABET}]{${chars}}$`);

export function newShareId(chars = limitsConfig.share.idChars): string {
  let id = "";
  for (let i = 0; i < chars; i += 1) id += ALPHABET[randomInt(ALPHABET.length)];
  return id;
}

/**
 * The answers as they may be stored: the schema drops what it does not list (the words read from a quote photo, form
 * keys the reader added), and every free-text name has long digit runs masked, as phone numbers typed into a label.
 * Returns null when the body is not a form the engine can read.
 */
export function cleanDraft(value: unknown, minDigits = limitsConfig.maskDigitsAtLeast): Draft | null {
  const parsed = draftSchema.safeParse(value);
  if (!parsed.success) return null;
  const mask = (text: string) => maskLongDigits(text, minDigits);
  const draft = parsed.data as Draft;
  return {
    ...draft,
    items: draft.items.map((item, i) => ({
      ...item,
      key: `item-${i + 1}`,
      ...(item.label !== undefined ? { label: mask(item.label) } : {}),
    })),
    loads: draft.loads.map((load) => (load.other ? { ...load, other: { ...load.other, name: mask(load.other.name) } } : load)),
  };
}

/** Stores the cleaned answers and returns the new link's record. Expired links are deleted on the way. */
export function saveShare(db: Db, draft: Draft, locale: Locale, now: Date, days = limitsConfig.retentionDays.share): SharedCheck {
  db.prepare("DELETE FROM share WHERE expires_at <= ?").run(now.toISOString());
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + days * DAY_MS).toISOString();
  const insert = db.prepare("INSERT OR IGNORE INTO share (id, draft, locale, created_at, expires_at) VALUES (?, ?, ?, ?, ?)");
  // 57^10 ids make a clash practically impossible; a clash simply draws again.
  for (;;) {
    const id = newShareId();
    if (insert.run(id, JSON.stringify(draft), locale, createdAt, expiresAt).changes === 1) return { id, draft, locale, createdAt, expiresAt };
  }
}

/** The stored check, or null when the id is malformed, unknown or past its date. */
export function loadShare(db: Db, id: string, now: Date): SharedCheck | null {
  if (!shareIdPattern().test(id)) return null;
  const row = db.prepare("SELECT draft, locale, created_at, expires_at FROM share WHERE id = ?").get(id) as
    | { draft: string; locale: string; created_at: string; expires_at: string }
    | undefined;
  if (!row || row.expires_at <= now.toISOString()) return null;
  const draft = cleanDraft(JSON.parse(row.draft));
  if (!draft) return null;
  return { id, draft, locale: isLocale(row.locale) ? row.locale : defaultLocale, createdAt: row.created_at, expiresAt: row.expires_at };
}

/** True while the visitor (hashed IP) is under config/limits.json perIpPerDay.share today. Does not count. */
export function underShareLimit(db: Db, ipHash: string, now: Date, max = limitsConfig.perIpPerDay.share): boolean {
  const row = db.prepare("SELECT n FROM ip_count WHERE day = ? AND ip_hash = ? AND task = ?").get(utcDay(now), ipHash, TASK) as
    | { n: number }
    | undefined;
  return (row?.n ?? 0) < max;
}
