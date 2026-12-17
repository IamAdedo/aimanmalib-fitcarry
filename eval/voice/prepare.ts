// Hausa, Yoruba and Igbo Listen clips (ADR 0051), step 1 of 2: write a job folder for the voice run.
//   npx tsx --tsconfig tsconfig.json eval/voice/prepare.ts <job-folder>
// The folder gets texts.json (per language: the words shown, the words read and the verdict phrase), settings.json
// (config/eval.json nigerianVoice) and the job scripts. Step 2 runs off this machine (models and recognisers are large):
//   cd <job-folder> && bash run.sh        # writes the clips, gen.json, asr-*.json and measure.json to $KELUAR
// Only keys each language already has are used (verdict, installer-questions title, first installer question): nothing
// is translated here.
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import evalConfig from "../../config/eval.json";
import { spokenText } from "@/audio/script";
import type { Catalog } from "@/check/catalog";
import { toEngineInput } from "@/check/draft";
import { loadCatalog } from "@/check/load-catalog";
import { questionTexts } from "@/check/present";
import { sampleDraft } from "@/check/samples";
import type { Locale } from "@/config/site";
import { runCheck } from "@/engine";
import { formatMessage } from "@/i18n/format";

export const voiceConfig = evalConfig.nigerianVoice;

export interface VoiceText {
  text: string;
  spoken: string;
  verdict: string;
}

/** What a clip says in one language: the sample's verdict, then the first question for the installer. */
export function voiceText(catalog: Catalog, locale: Locale, sampleId: string): VoiceText | null {
  const sample = catalog.samples.find((s) => s.id === sampleId);
  if (!sample) return null;
  const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
  const t = (key: string) => formatMessage(locale, key);
  const verdict = t(`verdict.${result.verdict}`);
  const question = questionTexts(locale, result)[0] ?? t("questionsBlock.none");
  const text = `${verdict}. ${t("questionsBlock.title")}: ${question}`;
  return { text, spoken: spokenText(text), verdict };
}

function main(job: string) {
  const here = dirname(fileURLToPath(import.meta.url));
  const catalog = loadCatalog();
  const texts = Object.fromEntries(
    Object.keys(voiceConfig.locales).map((locale) => [locale, voiceText(catalog, locale as Locale, voiceConfig.sample)]),
  );
  mkdirSync(job, { recursive: true });
  writeFileSync(join(job, "texts.json"), `${JSON.stringify(texts, null, 1)}\n`);
  writeFileSync(join(job, "settings.json"), `${JSON.stringify(voiceConfig, null, 1)}\n`);
  for (const f of ["run.sh", "gen.py", "asr_whisper.py", "asr_omni.py", "measure.py"]) copyFileSync(join(here, f), join(job, f));
  console.log(`job folder ready: ${job}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const job = process.argv[2];
  if (!job) throw new Error("usage: prepare.ts <job-folder>");
  main(job);
}
