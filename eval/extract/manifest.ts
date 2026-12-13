// Ties each committed golden document to the inputs it was drawn from (ADR 0028). `npm run eval:render` writes the
// manifest; a test compares it with the files on disk, so a source, layout or drawing code changed without a new render
// (or a document edited by hand) fails the suite instead of scoring readers against a stale picture.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { docFileName, extractEval, type GoldenCase } from "./golden";

export type Manifest = Record<string, { source: string; doc: string }>;

/** Files every drawing depends on, besides the case's own source JSON (and its base's, for a photo). */
const sharedInputs = ["eval/extract/layout.json", "eval/extract/templates.ts", "eval/extract/render.ts"];

const sha256 = (parts: (Buffer | string)[]) => {
  const h = createHash("sha256");
  for (const p of parts) h.update(p).update("\0");
  return h.digest("hex");
};

export const manifestPath = (root: string) => join(root, extractEval.docsDir, extractEval.manifestFile);

/** Hash of everything the document for this case is drawn from. */
export function sourceHash(root: string, c: GoldenCase): string {
  const own = [join(extractEval.sourceDir, `${c.source.id}.json`)];
  if ("base" in c.source) own.push(join(extractEval.sourceDir, `${c.drawn.id}.json`));
  const files = [...own, ...sharedInputs].map((f) => readFileSync(join(root, f)));
  return sha256([...files, JSON.stringify(extractEval.page)]);
}

export const docHash = (root: string, c: GoldenCase) => sha256([readFileSync(join(root, extractEval.docsDir, docFileName(c)))]);

export function buildManifest(root: string, cases: GoldenCase[]): Manifest {
  return Object.fromEntries([...cases].sort((a, b) => a.id.localeCompare(b.id)).map((c) => [c.id, { source: sourceHash(root, c), doc: docHash(root, c) }]));
}

export const readManifest = (root: string): Manifest => JSON.parse(readFileSync(manifestPath(root), "utf8")) as Manifest;
