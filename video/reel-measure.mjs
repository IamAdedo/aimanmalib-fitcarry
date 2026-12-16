// Runs inside the render sandbox, after the render: normalises the loudness of raw.mp4 to the target in reel.json (two passes),
// writes reel.mp4 and measures it into REEL.json.   node reel-measure.mjs <folder with raw.mp4>
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, statSync, writeFileSync } from "node:fs";

const out = process.argv[2];
const { loudness, voice } = JSON.parse(readFileSync("reel.json", "utf8"));
const run = (tool, args) => {
  const r = spawnSync(tool, args, { encoding: "utf8", maxBuffer: 1e8 });
  if (r.status !== 0) throw new Error(`${tool} failed: ${r.stderr.slice(-800)}`);
  return r;
};
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const target = `loudnorm=I=${loudness.lufs}:TP=${loudness.truePeak}:LRA=11`;
const measure = (file) => {
  const { stderr } = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", `${target}:print_format=json`, "-f", "null", "-"]);
  return JSON.parse(stderr.slice(stderr.lastIndexOf("{"), stderr.lastIndexOf("}") + 1));
};
const m = measure(`${out}/raw.mp4`);
const second = `${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
const file = `${out}/reel.mp4`;
run("ffmpeg", ["-y", "-v", "error", "-i", `${out}/raw.mp4`, "-c:v", "copy", "-af", second, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", file]);
const after = measure(file);
const probe = JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,pix_fmt,width,height", "-of", "json", file]).stdout);
const v = probe.streams.find((s) => s.codec_type === "video");
const report = {
  _nota: "Written by video/render-reel.sh: the upright cut as rendered.",
  sha256: sha(file), bytes: statSync(file).size, seconds: Number(Number(probe.format.duration).toFixed(2)),
  width: v.width, height: v.height, codec: v.codec_name, pixels: v.pix_fmt,
  lufs: Number(after.input_i), truePeak: Number(after.input_tp), html: sha("index.html"),
  voice: voice.map(({ id }) => ({ id, sha256: sha(`work/suara/${id}.mp3`) })),
};
writeFileSync(`${out}/REEL.json`, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
