import { ImageResponse } from "next/og";
import { brandColors } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { cardViews, type Tone } from "@/check/present";
import { formatMessage } from "@/i18n/format";
import { formatNaira } from "@/i18n/display";
import { cardFonts } from "@/og/fonts";
import { sharedView } from "./load";

// Link-preview card of one shared check (PRD 5.6): the verdict band in its colour, the quote total and city, and the
// three cards that most need a look. Words come from messages/<locale>.json in the language the link was made in.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";

const SUN = 180;
const RANK: Record<Tone, number> = { fail: 3, warn: 2, neutral: 1, pass: 0 };
const VERDICT_TONE = { looks_right: "pass", check_before_you_pay: "warn", dont_pay_yet: "fail" } as const;

export async function generateImageMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = sharedView(id);
  const locale = view?.shared.locale ?? "en";
  const verdict = view ? formatMessage(locale, `verdict.${view.result.verdict}`) : siteConfig.name;
  return [{ id: "card", size, contentType, alt: formatMessage(locale, "shared.ogAlt", { verdict }) }];
}

export default async function SharedCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = sharedView(id);
  const fonts = await cardFonts();
  const { night, sun, paper } = brandColors;
  if (!view) {
    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: 80, background: night, color: sun, fontSize: 64, fontFamily: "Bricolage" }}>
        {siteConfig.name}
      </div>,
      { ...size, fonts },
    );
  }
  const { locale, draft } = view.shared;
  const t = (key: string, p?: Record<string, string | number>) => formatMessage(locale, key, p);
  const tone = VERDICT_TONE[view.result.verdict];
  const total = draft.quoteTotal ? formatNaira(locale, draft.quoteTotal) : t("shared.noTotal");
  const top = cardViews(locale, view.result)
    .filter((c) => c.tone !== "neutral")
    .map((c, i) => ({ c, i }))
    .sort((a, b) => RANK[b.c.tone] - RANK[a.c.tone] || a.i - b.i)
    .slice(0, 3)
    .map(({ c }) => c);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: night, color: paper, fontFamily: "Atkinson", position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "48px 72px 44px", background: brandColors[tone] }}>
          <div style={{ fontSize: 30, fontFamily: "Bricolage", fontWeight: 700, color: paper }}>{siteConfig.name}</div>
          <div style={{ marginTop: 14, fontSize: 92, lineHeight: 1, fontFamily: "Bricolage", fontWeight: 700, letterSpacing: -2 }}>
            {t(`verdict.${view.result.verdict}`)}
          </div>
          <div style={{ marginTop: 18, fontSize: 36 }}>{t("shared.ogTotal", { total, city: view.cityName })}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "28px 72px 0", gap: 14 }}>
          {top.map((c) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", fontSize: 34 }}>
              <div style={{ width: 22, height: 22, borderRadius: 11, marginRight: 22, background: c.tone === "pass" ? brandColors.pass : c.tone === "warn" ? sun : brandColors.fail }} />
              <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 700 }}>{t(`card.${c.id}`)}</div>
              <div style={{ display: "flex", marginLeft: 18, color: sun }}>{t(`status.${c.status}`)}</div>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 72, bottom: 40, fontSize: 28, color: paper, opacity: 0.85 }}>{new URL(siteConfig.url).host}</div>
        <div style={{ position: "absolute", right: 96, bottom: 58, width: SUN, height: SUN / 2, background: sun, borderTopLeftRadius: SUN / 2, borderTopRightRadius: SUN / 2 }} />
        <div style={{ position: "absolute", right: 64, bottom: 50, width: SUN + 64, height: 8, background: paper }} />
      </div>
    ),
    { ...size, fonts },
  );
}
