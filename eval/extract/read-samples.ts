// Reads the document behind each one-tap sample (A, B, C) once with the live quote reader and keeps the reading
// (PRD 5.4, ADR 0008, ADR 0029):  npm run eval:samples
// The sample ids come from config/check.json; each sample's document is the golden case with the same id. Any cached
// reading of that document is dropped first so the stored record names the model that really answered. Spend is
// logged as build use. tests/samples-golden.test.ts checks the stored readings against the samples.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import checkConfig from "../../config/check.json";
import { appDb, type Db } from "../../src/ai/db";
import { cacheKey, defaultClient, readQuote, type ReaderClient } from "../../src/ai/extract";
import { prepareFile, prepareText } from "../../src/ai/input";
import type { Reading } from "../../src/ai/reading";
import { modelConfig } from "../../src/ai/settings";
import { docFileName, extractEval, loadSources, resolveCases } from "./golden";
import { docHash } from "./manifest";

export type SampleReading = {
  _doc: string;
  sample: string;
  document: string;
  /** Same hash as the document's entry in the eval manifest. */
  documentHash: string;
  model: string;
  servedBy: string;
  promptVersion: string;
  readAt: string;
  stopReason: string | null;
  usd: number;
  reading: Reading;
};

const docNote =
  "The model's one reading of this sample's document, kept as read (npm run eval:samples). The one-tap sample itself is the hand-entered file next to it; tests/samples-golden.test.ts checks that this reading has the sample's quote total and its inverter, battery and panel lines.";

export const sampleReadingFile = (root: string, id: string) => join(root, extractEval.sampleReadingFile.replace("{id}", id));

export async function readSamples(opts: { root: string; client: ReaderClient; db: Db; now: Date }): Promise<SampleReading[]> {
  const cases = resolveCases(loadSources(opts.root));
  const out: SampleReading[] = [];
  for (const id of checkConfig.samples) {
    const c = cases.find((x) => x.id === id);
    if (!c) throw new Error(`sample ${id}: no golden case with that id`);
    const document = join(extractEval.docsDir, docFileName(c));
    const bytes = readFileSync(join(opts.root, document));
    const prepared = c.source.render.format === "text" ? prepareText(bytes.toString("utf8")) : await prepareFile(new Uint8Array(bytes));
    if (!prepared.ok) throw new Error(`sample ${id}: ${document} could not be prepared`);
    opts.db.prepare("DELETE FROM read_cache WHERE key = ?").run(cacheKey(prepared.hash));
    const result = await readQuote(prepared, { db: opts.db, client: opts.client, ipHash: null, now: opts.now, build: true });
    if (!result.ok) throw new Error(`sample ${id}: read failed (${result.reason})`);
    out.push({
      _doc: docNote,
      sample: id,
      document,
      documentHash: docHash(opts.root, c),
      model: result.model,
      servedBy: result.servedBy,
      promptVersion: modelConfig.promptVersion,
      readAt: opts.now.toISOString(),
      stopReason: result.stopReason,
      usd: Number(result.usd.toFixed(6)),
      reading: result.reading,
    });
  }
  return out;
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const client = defaultClient();
  if (!client) {
    console.error("ANTHROPIC_API_KEY is not set: nothing was read.");
    process.exit(2);
  }
  const records = await readSamples({ root, client, db: appDb(), now: new Date() });
  for (const r of records) {
    const file = sampleReadingFile(root, r.sample);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(r, null, 2)}\n`);
    console.log(`${r.sample}: ${r.servedBy}, ${r.stopReason}, $${r.usd.toFixed(4)} -> ${file}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
