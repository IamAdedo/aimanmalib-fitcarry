// Make the "Listen" clips (config/audio.json): each sample's result in words (src/audio/script.ts), read once by the
// ElevenLabs voice named in the config, saved to public/audio/<id>.mp3, and recorded in data/audio/clips.json with the
// transcript, the words read, the length and the sha256. Run by hand after the result or the words change
// (tests/audio.test.ts says when):
//   ELEVENLABS_API_KEY=… npx tsx --tsconfig tsconfig.json scripts/make-audio.ts [clip-id ...]
// Without ids every clip is made again; with ids only those, the others keep their entry. The key is read from the
// environment only and is never written anywhere.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadCatalog } from "@/check/load-catalog";
import { audioConfig, configuredText, spokenText, type MadeClip } from "@/audio/script";

const root = join(__dirname, "..");
const recordPath = join(root, "data", "audio", "clips.json");
const key = process.env.ELEVENLABS_API_KEY;
if (!key) throw new Error("ELEVENLABS_API_KEY is not set");
const only = process.argv.slice(2);
const record = JSON.parse(readFileSync(recordPath, "utf8")) as { clips: MadeClip[] };
const catalog = loadCatalog();
const { voice } = audioConfig;

async function speak(text: string, languageCode: string): Promise<Buffer> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voice.id}?output_format=${voice.format}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": key!, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: voice.model, language_code: languageCode }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return Buffer.from(await res.arrayBuffer());
}

function seconds(file: string): number {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return Math.round(Number(out.trim()) * 10) / 10;
}

async function main() {
  const made: MadeClip[] = [];
  for (const clip of audioConfig.clips) {
    const kept = record.clips.find((c) => c.id === clip.id);
    // A clip with its own engine (YarnGPT2 for Hausa) is made and measured by eval/voice (ADR 0051); its entry is kept.
    if ((only.length && !only.includes(clip.id)) || ("engine" in clip && clip.engine)) {
      if (kept) made.push(kept);
      continue;
    }
    const text = configuredText(catalog, clip);
    const spoken = spokenText(text);
    const mp3 = await speak(spoken, "languageCode" in clip && clip.languageCode ? clip.languageCode : clip.locale);
    if (mp3.length > audioConfig.maxBytes) throw new Error(`${clip.id}: ${mp3.length} bytes is over ${audioConfig.maxBytes}`);
    const file = `/audio/${clip.id}.mp3`;
    const path = join(root, "public", file);
    writeFileSync(path, mp3);
    made.push({
      id: clip.id,
      sample: clip.sample,
      locale: clip.locale,
      file,
      text,
      spoken,
      seconds: seconds(path),
      bytes: mp3.length,
      sha256: createHash("sha256").update(mp3).digest("hex"),
    });
    console.log(`${clip.id}: ${mp3.length} bytes`);
  }
  writeFileSync(recordPath, `${JSON.stringify({ ...record, clips: made }, null, 2)}\n`);
}

void main();
