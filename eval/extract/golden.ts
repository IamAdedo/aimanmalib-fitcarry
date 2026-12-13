// The golden set for the extraction eval (PRD 5.4): made-up quotes stored as JSON. Each source holds the exact reading a
// perfect reader returns ("truth"); the documents are drawn from it, so the right answer is known to the digit.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import evalConfig from "../../config/eval.json";

export type TruthSpec = Partial<Record<"w" | "kva" | "kw" | "v" | "ah" | "kwh" | "mppt_max_pv_w" | "surge_w" | "idle_w", number>> & {
  chemistry?: string;
};

export type TruthItem = {
  category: string;
  description: string;
  brand: string | null;
  model: string | null;
  quantity: number | null;
  spec: TruthSpec;
  unit_price: number | null;
  line_total: number | null;
  warranty_years: number | null;
};

export type Truth = { currency: string; items: TruthItem[]; quote_total: number | null; vat_included: boolean | null };

export type Render =
  | { template: "invoice"; format: "png" | "pdf"; accent?: string; breakBefore?: number }
  | { template: "handwritten"; format: "png" }
  | { template: "whatsapp"; format: "text" };

export type PhotoRender = { format: "photo"; rotateDeg: number; blurSigma: number; noise: number; jpegQuality: number; darken: number };

export type Installer = { name: string; address: string; phone: string };

type Common = { id: string; title: string };
export type DrawnSource = Common & {
  render: Render;
  installer: Installer;
  customer: string;
  date: string;
  ref: string;
  vat?: { rate: number; subtotal: number; amount: number };
  includedWord?: string;
  chat?: string[];
  terms?: string[];
  truth: Truth;
};
export type PhotoSource = Common & { base: string; render: PhotoRender };
export type Source = DrawnSource | PhotoSource;

/** A golden case ready to render or score: photo variants carry their base's drawing and truth. */
export type GoldenCase = { id: string; title: string; source: Source; drawn: DrawnSource; truth: Truth };

export const extractEval = evalConfig.extract;

export function loadSources(root: string): Source[] {
  const dir = join(root, extractEval.sourceDir);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Source);
}

export function resolveCases(sources: Source[]): GoldenCase[] {
  const byId = new Map(sources.map((s) => [s.id, s]));
  return sources.map((source) => {
    const drawn = "base" in source ? byId.get(source.base) : source;
    if (!drawn || "base" in drawn) throw new Error(`golden case ${source.id}: base must be a drawn source`);
    return { id: source.id, title: source.title, source, drawn, truth: drawn.truth };
  });
}

/** File name of the generated document for a case (in extractEval.docsDir). */
export function docFileName(c: GoldenCase): string {
  const format = c.source.render.format;
  const ext = format === "photo" ? "jpg" : format === "text" ? "txt" : format;
  return `${c.id}.${ext}`;
}
