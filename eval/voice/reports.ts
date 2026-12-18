// Every recorded voice run (docs/eval/<reportPrefix>-<date>.json, ADR 0051), oldest first. A run may try only some
// voices or languages; a shipped clip is the chosen candidate of a run that passed its language.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import evalConfig from "../../config/eval.json";

const voiceConfig = evalConfig.nigerianVoice;

export interface VoiceRow { asr: string; clip: string; locale: string; cer: number; verdict_err: number; pass: boolean; heard: string }
export interface VoiceReport {
  file: string;
  date: string;
  texts: Record<string, { text: string; spoken: string; verdict: string }>;
  rows: VoiceRow[];
  passed: string[];
  chosen: Record<string, string>;
  clips: { file: string; voice: string; bytes: number | null }[];
}

export function voiceReports(root: string): VoiceReport[] {
  const dir = join(root, voiceConfig.reportDir);
  return readdirSync(dir)
    .filter((f) => f.startsWith(`${voiceConfig.reportPrefix}-`) && f.endsWith(".json"))
    .sort()
    .map((f) => ({ ...(JSON.parse(readFileSync(join(dir, f), "utf8")) as Omit<VoiceReport, "file">), file: join(dir, f) }));
}

/** The run whose chosen candidate for this language is the shipped MP3 (same voice and size), or undefined. */
export function shippedFrom(reports: VoiceReport[], locale: string, voice: string, bytes: number): VoiceReport | undefined {
  return reports.find((r) => {
    const pick = r.passed.includes(locale) ? r.clips.find((c) => c.file === r.chosen[locale]) : undefined;
    return pick?.voice === voice && pick.bytes === bytes;
  });
}
