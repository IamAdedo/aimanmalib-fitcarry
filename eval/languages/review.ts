// Second reading of the partial languages (ADR 0035): a model other than the one that wrote the strings reads each
// locale's catalog beside English and lists strings that are wrong in meaning, unnatural, misspelt or rude.
//   npx tsx eval/languages/review.ts --model <name> [--apply] [ha yo …]
// It talks to an OpenAI-compatible chat endpoint (config/eval.json languageReview.endpoint) with stream: false and a
// named model, and the router key from the environment variable named in languageReview.keyEnv. The report goes to docs/eval/<reportPrefix>-<date>.md; --apply writes the kept fixes into
// messages/<locale>.json. Tests call reviewLocale with a fake fetch.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import evalConfig from "../../config/eval.json";
import { fixedText, flatten, type Finding } from "../pidgin/review";

export const languageConfig = evalConfig.languageReview;
type Tree = { [k: string]: string | Tree };
type Language = { name: string; spelling: string };
export type Item = { key: string; en: string; text: string };
export type Kept = Finding & { fixed: string };
export type Usage = { prompt: number; completion: number };
export type LocaleRun =
  | { ok: true; locale: string; strings: number; summary: string; findings: Kept[]; dropped: Finding[]; servedBy: string; usage: Usage; ms: number }
  | { ok: false; locale: string; reason: string };
export type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

/** Request headers: the router key goes as a Bearer token when one is given. */
export function requestHeaders(apiKey?: string): Record<string, string> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;
  return headers;
}

/** Why a reply was not read; 401 and 403 name the key variable to set. */
export function httpReason(status: number, hadKey: boolean): string {
  if (status !== 401 && status !== 403) return `HTTP ${status}`;
  return hadKey
    ? `HTTP ${status}: the router refused the key in ${languageConfig.keyEnv}`
    : `HTTP ${status}: the router wants a key; set ${languageConfig.keyEnv}`;
}

export function language(locale: string): Language {
  const found = (languageConfig.languages as Record<string, Language>)[locale];
  if (!found) throw new Error(`no languageReview.languages entry for ${locale}`);
  return found;
}

/** Every string of a locale with its English source, in catalog order. */
export function items(en: Tree, catalog: Tree): Item[] {
  const english = flatten(en);
  return [...flatten(catalog)].filter(([key]) => english.has(key)).map(([key, text]) => ({ key, en: english.get(key)!, text }));
}

export function systemPrompt(template: string, lang: Language): string {
  return template.replaceAll("{language}", lang.name).replaceAll("{spelling}", lang.spelling).trim();
}

export function buildRequest(list: Item[], system: string, model: string) {
  return {
    model,
    stream: false,
    max_tokens: languageConfig.maxTokens,
    messages: [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify(list, null, 1) },
    ],
  };
}

/** The JSON object in a reply, also when the model wraps it in a code fence or a sentence. */
export function parseReview(text: string): { findings: Finding[]; summary: string } | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const out = JSON.parse(text.slice(start, end + 1)) as { findings?: unknown; summary?: unknown };
    if (!Array.isArray(out.findings)) return null;
    return { findings: out.findings as Finding[], summary: typeof out.summary === "string" ? out.summary : "" };
  } catch {
    return null;
  }
}

export async function reviewLocale(opts: {
  root: string;
  locale: string;
  model: string;
  fetch: Fetch;
  apiKey?: string;
  now?: () => number;
}): Promise<LocaleRun> {
  const { root, locale, model } = opts;
  const clock = opts.now ?? Date.now;
  const read = (f: string) => JSON.parse(readFileSync(join(root, f), "utf8")) as Tree;
  const list = items(read("messages/en.json"), read(`messages/${locale}.json`));
  const system = systemPrompt(readFileSync(join(root, "prompts", "language-review.md"), "utf8"), language(locale));
  const started = clock();
  let reply: { ok: boolean; status: number; json(): Promise<unknown> };
  try {
    reply = await opts.fetch(languageConfig.endpoint, {
      method: "POST",
      headers: requestHeaders(opts.apiKey),
      body: JSON.stringify(buildRequest(list, system, model)),
      signal: AbortSignal.timeout(languageConfig.timeoutMs),
    });
  } catch (error) {
    return { ok: false, locale, reason: error instanceof Error ? error.message : String(error) };
  }
  if (!reply.ok) return { ok: false, locale, reason: httpReason(reply.status, Boolean(opts.apiKey)) };
  const body = (await reply.json()) as {
    model?: string;
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const review = parseReview(body.choices?.[0]?.message?.content ?? "");
  if (!review) return { ok: false, locale, reason: "no JSON review in the reply" };
  // fixedText checks the quoted text and the {placeholders} against the string; it names the string field `pcm`.
  const pairs = list.map((i) => ({ key: i.key, en: i.en, pcm: i.text }));
  const findings: Kept[] = [];
  const dropped: Finding[] = [];
  for (const f of review.findings) {
    const fixed = fixedText(f, pairs);
    if (fixed === null) dropped.push(f);
    else findings.push({ ...f, fixed });
  }
  const usage = { prompt: body.usage?.prompt_tokens ?? 0, completion: body.usage?.completion_tokens ?? 0 };
  return { ok: true, locale, strings: list.length, summary: review.summary, findings, dropped, servedBy: body.model ?? model, usage, ms: clock() - started };
}

/** Writes each kept fix into the locale's catalog; returns the catalog with the fixes. */
export function applyFixes(catalog: Tree, findings: Kept[]): Tree {
  const out = structuredClone(catalog);
  for (const f of findings) {
    const parts = f.key.split(".");
    let node: Tree = out;
    for (const part of parts.slice(0, -1)) node = node[part] as Tree;
    node[parts.at(-1)!] = f.fixed;
  }
  return out;
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

export function report(runs: LocaleRun[], model: string, date: Date, applied: boolean): string {
  const lines = [
    `# Second reading of the partial languages, ${date.toISOString().slice(0, 10)}`,
    "",
    `\`npx tsx eval/languages/review.ts --model ${model}${applied ? " --apply" : ""}\` at ${date.toISOString().slice(0, 16).replace("T", " ")} UTC.`,
    `Model \`${model}\` through the house model router (OpenAI-compatible, stream false), a different model from the one that`,
    "wrote the strings. It read each catalog beside English with `prompts/language-review.md`. The router is on a flat plan,",
    "so the cost per call is shown as token use, not dollars.",
    applied ? "Kept fixes were written into `messages/<locale>.json` by `--apply`." : "Kept fixes were not applied by the script.",
    "",
  ];
  for (const run of runs) {
    const name = language(run.locale).name;
    if (!run.ok) {
      lines.push(`## ${name} (\`${run.locale}\`): not read`, "", `Reason: ${run.reason}.`, "");
      continue;
    }
    lines.push(
      `## ${name} (\`${run.locale}\`)`,
      "",
      `${run.strings} strings; served by \`${run.servedBy}\`; ${run.usage.prompt} prompt and ${run.usage.completion} completion tokens; ${(run.ms / 1000).toFixed(1)} s.`,
      "",
      run.summary || "(no summary)",
      "",
      `Flagged and kept: ${run.findings.length}. Dropped: ${run.dropped.length} (key not sent, quoted text not in the string, or a changed {placeholder}).`,
      "",
    );
    if (run.findings.length)
      lines.push(
        "| Key | Problem | Now | Suggested | Why |",
        "| --- | --- | --- | --- | --- |",
        ...run.findings.map((f) => `| \`${f.key}\` | ${f.problem} | ${cell(f.current)} | ${cell(f.suggestion)} | ${cell(f.why)} |`),
        "",
      );
  }
  return lines.join("\n");
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const args = process.argv.slice(2);
  const at = args.indexOf("--model");
  const model = (at >= 0 ? args[at + 1] : "") || languageConfig.model;
  if (!model) throw new Error("name a model: --model <name> (or config/eval.json languageReview.model)");
  const apply = args.includes("--apply");
  const asked = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--model");
  const locales = asked.length ? asked : languageConfig.locales;
  const apiKey = process.env[languageConfig.keyEnv] || undefined;
  const runs: LocaleRun[] = [];
  for (const locale of locales) {
    const run = await reviewLocale({ root, locale, model, apiKey, fetch: fetch as unknown as Fetch });
    runs.push(run);
    console.log(run.ok ? `${locale}: ${run.findings.length} kept, ${run.dropped.length} dropped` : `${locale}: ${run.reason}`);
    if (run.ok && apply && run.findings.length) {
      const file = join(root, "messages", `${locale}.json`);
      writeFileSync(file, JSON.stringify(applyFixes(JSON.parse(readFileSync(file, "utf8")) as Tree, run.findings), null, 2) + "\n");
    }
  }
  const now = new Date();
  const out = join(root, languageConfig.reportDir, `${languageConfig.reportPrefix}-${now.toISOString().slice(0, 10)}.md`);
  writeFileSync(out, report(runs, model, now, apply));
  console.log(`report -> ${out}`);
  if (runs.some((r) => !r.ok)) process.exit(2);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
