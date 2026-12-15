// Writes the dot map of the "What's next" scene into video/index.tmpl from data/cities.json: one dot for each place FitCarry
// has NASA POWER sunlight data for, placed by its latitude and longitude, with Lagos and Abuja marked. Not a border drawing.
//   node video/places.mjs   (then the video kit `bina <repo>`)
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const film = JSON.parse(readFileSync(root + "video/filem.json", "utf8")).peta;
const { cities } = JSON.parse(readFileSync(root + "data/cities.json", "utf8"));
const tmplPath = root + "video/index.tmpl";
const tmpl = readFileSync(tmplPath, "utf8");

export const project = (lat, lon) => ({
  x: Math.round((lon - film.lonMin) * film.pxPerDegree),
  y: Math.round((film.latMax - lat) * film.pxPerDegree),
});

const dots = cities.map((c) => {
  const { x, y } = project(c.lat, c.lon);
  const pin = film.pins.includes(c.id);
  return pin
    ? `<circle class="pin" data-id="${c.id}" cx="${x}" cy="${y}" r="16" /><text class="pin-label" x="${x + 28}" y="${y + 12}">${c.name}</text>`
    : `<circle class="dot" data-id="${c.id}" cx="${x}" cy="${y}" r="7" />`;
});
const w = Math.round((film.lonMax - film.lonMin) * film.pxPerDegree);
const h = Math.round((film.latMax - film.latMin) * film.pxPerDegree);
const legend = `<text class="legend" x="0" y="${h + 70}">${film.legend}</text>`;
const svg = `<svg id="next-map" class="places" width="${w}" height="${h + 80}" viewBox="0 0 ${w} ${h + 80}" aria-hidden="true">${dots.join("")}${legend}</svg>`;
const start = "<!--PLACES:start-->", end = "<!--PLACES:end-->";
const a = tmpl.indexOf(start), b = tmpl.indexOf(end);
if (a < 0 || b < a) throw new Error("index.tmpl has no PLACES markers");
writeFileSync(tmplPath, tmpl.slice(0, a + start.length) + svg + tmpl.slice(b));
console.log(`${cities.length} places → index.tmpl (${w}×${h})`);
