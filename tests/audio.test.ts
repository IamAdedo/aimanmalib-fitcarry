// The "Listen" clips (config/audio.json): each one was made from the words the result says today, the file on disk is the
// one recorded, it is small enough for a phone, and a language with no clip of its own falls back and says so. Expected
// words come from the engine and messages at test time, so a changed result or wording fails here until
// scripts/make-audio.ts is run again.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import audio from "@config/audio.json";
import made from "@data/audio/clips.json";
import site from "@config/site.json";
import { clipFor, clipText, listenProps, spokenText } from "@/audio/script";
import { loadCatalog } from "@/check/load-catalog";
import { toEngineInput } from "@/check/draft";
import { cardViews, questionTexts } from "@/check/present";
import { sampleDraft } from "@/check/samples";
import { runCheck } from "@/engine";
import type { Locale } from "@/config/site";
import { formatMessage } from "@/i18n/format";

const catalog = loadCatalog();
const clips = made.clips;

describe("listen clips", () => {
  it("has one made clip for every configured clip, and no other", () => {
    expect(clips.map((c) => c.id).sort()).toEqual(audio.clips.map((c) => c.id).sort());
  });

  it.each(audio.clips)("$id says what the result says today", (clip) => {
    const record = clips.find((c) => c.id === clip.id)!;
    const text = clipText(catalog, clip.locale as Locale, clip.sample);
    expect(text.length).toBeGreaterThan(40);
    expect(record.text).toBe(text);
    expect(record.spoken).toBe(spokenText(text));
  });

  it.each(audio.clips)("$id is the recorded mp3 and fits the size limit", (clip) => {
    const record = clips.find((c) => c.id === clip.id)!;
    expect(record.file).toBe(`/audio/${clip.id}.mp3`);
    const mp3 = readFileSync(join(__dirname, "..", "public", record.file));
    expect(mp3.byteLength).toBe(record.bytes);
    expect(mp3.byteLength).toBeLessThanOrEqual(audio.maxBytes);
    expect(createHash("sha256").update(mp3).digest("hex")).toBe(record.sha256);
    expect(record.seconds).toBeGreaterThan(5);
  });

  it("swaps unit symbols for words in what is read, not in the transcript", () => {
    expect(spokenText("about 2.2 kWh a night")).toBe("about 2.2 kilowatt hours a night");
    expect(spokenText("a 4,000 W inverter")).toBe("a 4,000 watts inverter");
  });

  it("names the verdict, every failing check and the first installer question", () => {
    const sample = catalog.samples.find((s) => s.id === "a")!;
    const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
    const text = clipText(catalog, "en", "a");
    expect(text).toContain(formatMessage("en", `verdict.${result.verdict}`));
    const failing = cardViews("en", result).filter((c) => c.tone === "fail");
    expect(failing.length).toBeGreaterThan(0);
    for (const c of failing) expect(text).toContain(formatMessage("en", `card.${c.id}`));
    expect(text).toContain(questionTexts("en", result)[0]!.trim());
    expect(clipText(catalog, "en", "no-such-sample")).toBe("");
  });

  it("falls back to the configured language and says so; audio off hides the block", () => {
    for (const locale of site.locales as Locale[]) {
      const clip = clipFor(locale, "a");
      expect(clip).not.toBeNull();
      const own = audio.clips.some((c) => c.locale === locale && c.sample === "a");
      expect(clip!.inOtherLanguage).toBe(!own);
      const props = listenProps((k, p) => formatMessage(locale, k, p), locale, "a")!;
      expect(props.labels.other).toBe(own ? "" : formatMessage(locale, "listen.otherLanguage"));
      expect(props.lang).toBe(own ? locale : audio.fallbackLocale);
    }
    expect(clipFor("en", "no-such-sample")).toBeNull();
  });
});

// The README says which languages the Listen clip is in; a clip added or removed in config/audio.json must change that
// line too (docs/eval/voice-languages-2026-12-14.md).
describe("README on the Listen languages", () => {
  const names: Record<string, string> = { en: "English", pcm: "Pidgin", ha: "Hausa", yo: "Yoruba", ig: "Igbo" };
  const line = readFileSync(join(__dirname, "..", "README.md"), "utf8")
    .split("\n")
    .find((l) => l.includes("The Listen clip is in"));

  it("names exactly the languages that have a clip", () => {
    expect(line).toBeDefined();
    const clause = (line ?? "").split("The Listen clip is in ")[1]?.split(":")[0] ?? "";
    const withClip = [...new Set(audio.clips.map((c) => names[c.locale]))].sort();
    const named = Object.values(names).filter((n) => clause.includes(n)).sort();
    expect(named).toEqual(withClip);
  });
});
