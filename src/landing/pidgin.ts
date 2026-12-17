// The "E fit carry?" section of the landing page: one made-up sample's verdict in Pidgin, worked out by the engine with
// the same messages the result page uses, and the Listen clip recorded for it. config/landing.json pidgin picks the
// language and the sample; nothing here is typed by hand, so a rule or copy change moves the section with the result page.
import landing from "@config/landing.json";
import { isLocale, type Locale } from "@/config/site";
import type { Catalog } from "@/check/catalog";
import { toEngineInput } from "@/check/draft";
import { cardViews, leadCard, toneOf, verdictTone } from "@/check/present";
import { cityOf, resultLead } from "@/check/result-context";
import { sampleDraft } from "@/check/samples";
import { betaClips, clipFor, shortText, type ListenProps } from "@/audio/script";
import { runCheck } from "@/engine";
import { formatMessage } from "@/i18n/format";

type T = (key: string, params?: Record<string, string | number>) => string;

export interface PidginVerdict {
  lang: Locale;
  tone: "pass" | "warn" | "fail";
  lead: string;
  verdict: string;
  why: { card: string; text: string } | null;
}

export const pidginConfig = landing.pidgin;

function pidginLocale(): Locale {
  if (!isLocale(pidginConfig.locale)) throw new Error(`landing pidgin: unknown language ${pidginConfig.locale}`);
  return pidginConfig.locale;
}

/** The configured sample's verdict band in the configured language; null when the sample does not exist. */
export function pidginVerdict(catalog: Catalog): PidginVerdict | null {
  const lang = pidginLocale();
  const sample = catalog.samples.find((s) => s.id === pidginConfig.sample);
  if (!sample) return null;
  const draft = sampleDraft(sample);
  const city = cityOf(catalog, draft);
  if (!city) return null;
  const t: T = (key, params) => formatMessage(lang, key, params);
  const result = runCheck(toEngineInput(draft, catalog));
  const top = leadCard(cardViews(lang, result));
  return {
    lang,
    tone: verdictTone[result.verdict],
    lead: resultLead(t, draft, city),
    verdict: t(`verdict.${result.verdict}`),
    why: top && toneOf(top.status) !== "pass" ? { card: t(`card.${top.id}`), text: top.text } : null,
  };
}

/** The Listen block for that sample's own clip in that language, labelled in the visitor's language; null without a clip. */
export function pidginListen(t: T): ListenProps | null {
  const clip = clipFor(pidginLocale(), pidginConfig.sample);
  if (!clip || clip.inOtherLanguage) return null;
  return {
    file: clip.file,
    text: clip.text,
    lang: clip.locale,
    labels: {
      title: t("landing.pidgin.listen"),
      play: t("listen.play"),
      pause: t("listen.pause"),
      length: t("listen.seconds", { seconds: Math.round(clip.seconds) }),
      other: "",
    },
  };
}

export interface OtherVoice {
  lang: string;
  tone: "pass" | "warn" | "fail";
  verdict: string;
  listen: ListenProps;
}

/** One card for every other beta language with its own clip of the same sample (ADR 0051): the verdict in that language
 *  and its recording, labelled beta in the visitor's language. Empty when there are none. */
export function otherVoices(t: T, catalog: Catalog): OtherVoice[] {
  const sample = catalog.samples.find((s) => s.id === pidginConfig.sample);
  if (!sample) return [];
  const tone = verdictTone[runCheck(toEngineInput(sampleDraft(sample), catalog)).verdict];
  return betaClips(pidginConfig.sample, [pidginLocale()]).flatMap((clip) => {
    const said = shortText(catalog, clip.locale as Locale, clip.sample);
    if (!said) return [];
    return [
      {
        lang: clip.locale,
        tone,
        verdict: said.verdict,
        listen: {
          file: clip.file,
          text: clip.text,
          lang: clip.locale,
          labels: {
            title: t(`footer.${clip.locale}`),
            play: t("listen.play"),
            pause: t("listen.pause"),
            length: t("listen.seconds", { seconds: Math.round(clip.seconds) }),
            other: t("listen.beta"),
          },
        },
      },
    ];
  });
}
