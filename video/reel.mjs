// Builds the upright cut of the demo film: video/reel.tmpl + video/reel.json -> video/reel.html.
// Voice takes and captions are the film's own: each caption keeps its distance from the start of its voice line, read from
// video/index.html, so the two cuts can never say different things. The five real quotes are read from video/index.tmpl.
//   node video/reel.mjs            write video/reel.html
//   node video/reel.mjs --check    fail when reel.html is not what the sources give
import { readFileSync, writeFileSync } from "node:fs";

const dir = new URL("./", import.meta.url).pathname;
const read = (f) => readFileSync(dir + f, "utf8");
const escape = (t) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function build() {
  const reel = JSON.parse(read("reel.json"));
  const film = read("index.html");
  const audio = new Map(
    [...film.matchAll(/<audio id="vo-([a-z]+)"[^>]*data-start="([\d.]+)" data-duration="([\d.]+)"/g)]
      .map(([, id, start, length]) => [id, { start: Number(start), length: Number(length) }]),
  );
  const captions = [...film.matchAll(/<div id="cap-([a-z]+)-(\d+)" class="clip cap" data-start="([\d.]+)" data-duration="([\d.]+)"[^>]*><span>(.*?)<\/span>/g)];
  const captionHtml = [], audioHtml = [];
  for (const { id, start } of reel.voice) {
    const take = audio.get(id);
    if (!take) throw new Error(`the film has no voice line "${id}"`);
    audioHtml.push(`<audio id="vo-${id}" class="clip" src="work/suara/${id}.mp3" data-start="${start.toFixed(2)}" data-duration="${take.length.toFixed(2)}" data-volume="1" data-track-index="20"></audio>`);
    const own = captions.filter((c) => c[1] === id);
    own.forEach(([, , n, at, length, text], i) => {
      const from = Number(at) - take.start + start;
      const next = own[i + 1] ? Number(own[i + 1][3]) - take.start + start : Infinity;
      const last = Math.min(Number(length), next - from);
      captionHtml.push(`<div id="cap-${id}-${n}" class="clip cap" data-start="${Math.max(0, from).toFixed(2)}" data-duration="${last.toFixed(2)}" data-track-index="30"><span>${text}</span></div>`);
    });
  }
  const rows = [...read("index.tmpl").matchAll(/<div class="q" id="seb-q\d"><span>([^<]+)<\/span><b class="(\w+)">([^<]+)<\/b>/g)].map(([, what, tone, answer], i) => {
    const [source, size, total] = what.split(" · ");
    return `<div class="q" id="real-${i}"><p><b>${total}</b>${size}<small>${source}</small></p><strong class="${tone}">${answer}</strong></div>`;
  });
  const scenes = Object.entries(reel.scenes);
  const values = { seconds: reel.seconds, width: reel.width, height: reel.height, scenes: JSON.stringify(reel.scenes) };
  scenes.forEach(([id, from], i) => {
    const end = scenes[i + 1]?.[1] ?? reel.seconds;
    values[`at.${id}`] = `data-start="${from}" data-duration="${(end - from).toFixed(2)}"`;
  });
  for (const [k, v] of Object.entries(reel.text)) values[k] = escape(v);
  return read("reel.tmpl")
    .replace("<!--CAPTIONS-->", captionHtml.join("\n        "))
    .replace("<!--VOICE-->", audioHtml.join("\n      "))
    .replace("<!--REAL-->", rows.join("\n          "))
    .replace(/\{\{([\w.]+)\}\}/g, (_, key) => {
      if (!(key in values)) throw new Error(`reel.tmpl asks for "${key}", reel.json has no such text`);
      return String(values[key]);
    });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const html = build();
  if (process.argv.includes("--check")) {
    if (read("reel.html") !== html) throw new Error("video/reel.html is stale: run node video/reel.mjs");
  } else writeFileSync(dir + "reel.html", html);
  console.log("reel.html", html.length, "characters");
}
