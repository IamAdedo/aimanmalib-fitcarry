// What a "Listen" clip says: a made-up sample's result in words, built from the same engine run and messages the result page
// shows (lead line, verdict, the checks that fail, the first question for the installer). scripts/make-audio.ts reads this
// aloud once; tests/audio.test.ts compares it with the words stored next to the clip, so a changed result cannot keep an old clip.
import audio from "@config/audio.json";
import made from "@data/audio/clips.json";
import site from "@config/site.json";
import { localeTag, type Locale } from "@/config/site";
import type { Catalog } from "@/check/catalog";
import { toEngineInput } from "@/check/draft";
import { cardViews, questionTexts } from "@/check/present";
import { cityOf, resultLead } from "@/check/result-context";
import { sampleDraft } from "@/check/samples";
import { runCheck } from "@/engine";
import { formatMessage } from "@/i18n/format";

export const audioConfig = audio;

export interface MadeClip {
  id: string;
  sample: string;
  locale: string;
  file: string;
  text: string;
  spoken: string;
  seconds: number;
  bytes: number;
  sha256: string;
}

const madeClips = (made as { clips: MadeClip[] }).clips;

/** The transcript for one sample in one language; empty when the sample does not exist. */
export function clipText(catalog: Catalog, locale: Locale, sampleId: string): string {
  const sample = catalog.samples.find((s) => s.id === sampleId);
  const city = sample ? cityOf(catalog, sampleDraft(sample)) : undefined;
  if (!sample || !city) return "";
  const t = (key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params);
  const draft = sampleDraft(sample);
  const result = runCheck(toEngineInput(draft, catalog));
  const failing = cardViews(locale, result).filter((c) => c.tone === "fail").map((c) => t(`card.${c.id}`));
  const fails = failing.length
    ? new Intl.ListFormat(localeTag(locale), { style: "long", type: "conjunction" }).format(failing)
    : t("listen.noFails");
  const text = t("listen.script", {
    lead: resultLead(t, draft, city),
    verdict: t(`verdict.${result.verdict}`),
    fails,
    question: questionTexts(locale, result)[0] ?? t("questionsBlock.none"),
  });
  return text.replace(/\s+/g, " ").trim();
}

export interface ShortText {
  text: string;
  spoken: string;
  verdict: string;
}

/** The short script, for languages that only carry some strings (ADR 0051): the verdict, then the first question for the
 *  installer, from keys the language already has. Nothing is translated for audio. */
export function shortText(catalog: Catalog, locale: Locale, sampleId: string): ShortText | null {
  const sample = catalog.samples.find((s) => s.id === sampleId);
  if (!sample) return null;
  const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
  const t = (key: string) => formatMessage(locale, key);
  const verdict = t(`verdict.${result.verdict}`);
  const question = questionTexts(locale, result)[0] ?? t("questionsBlock.none");
  const text = `${verdict}. ${t("questionsBlock.title")}: ${question}`;
  return { text, spoken: spokenText(text), verdict };
}

/** What a configured clip says: the full script, or the short one when the clip's config says "script": "short". */
export function configuredText(catalog: Catalog, clip: { locale: string; sample: string; script?: string }): string {
  const locale = clip.locale as Locale;
  return clip.script === "short" ? (shortText(catalog, locale, clip.sample)?.text ?? "") : clipText(catalog, locale, clip.sample);
}

/** The words sent to the voice: unit symbols swapped for words (config/audio.json "say"); the transcript keeps the symbols. */
export function spokenText(text: string): string {
  return Object.entries(audio.say).reduce((s, [from, to]) => s.split(from).join(to), ` ${text} `).trim();
}

/** The clip for a sample in this language, or the fallback language's clip; null when audio is off or none was made. */
export function clipFor(locale: Locale, sampleId: string): (MadeClip & { inOtherLanguage: boolean }) | null {
  if (!audio.enabled) return null;
  const own = madeClips.find((c) => c.sample === sampleId && c.locale === locale);
  if (own) return { ...own, inOtherLanguage: false };
  const other = madeClips.find((c) => c.sample === sampleId && c.locale === audio.fallbackLocale);
  return other ? { ...other, inOtherLanguage: true } : null;
}

/** A language still marked beta (config/site.json partialLocales): its clip says no native speaker has checked it. */
export function isBeta(locale: string): boolean {
  return site.partialLocales.includes(locale);
}

/** Clips in a beta language other than the ones named, for this sample: the landing page gives each one its own card. */
export function betaClips(sampleId: string, except: string[]): MadeClip[] {
  if (!audio.enabled) return [];
  return madeClips.filter((c) => c.sample === sampleId && isBeta(c.locale) && !except.includes(c.locale));
}

export interface ListenProps {
  file: string;
  text: string;
  lang: string;
  labels: { title: string; play: string; pause: string; length: string; other: string };
}

/** Everything the Listen block shows, as plain strings so a server page can hand it to the client component. */
export function listenProps(t: (key: string, params?: Record<string, string | number>) => string, locale: Locale, sampleId: string): ListenProps | null {
  const clip = clipFor(locale, sampleId);
  if (!clip) return null;
  return {
    file: clip.file,
    text: clip.text,
    lang: clip.locale,
    labels: {
      title: t("listen.title"),
      play: t("listen.play"),
      pause: t("listen.pause"),
      length: t("listen.seconds", { seconds: Math.round(clip.seconds) }),
      other: clip.inOtherLanguage ? t("listen.otherLanguage") : isBeta(clip.locale) ? t("listen.beta") : "",
    },
  };
}
