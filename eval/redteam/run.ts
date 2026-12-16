// Red team against a running site (PRD 5.7, H5): upload abuse, oversize bodies and prompt injection in a quote's text,
// photo and PDF, plus an injected Ask question.
//   npx tsx eval/redteam/run.ts --base https://… [--paid] [--spoof-ip 203.0.113.7] [--out docs/eval/redteam-<date>.md]
// Without --paid only requests the site refuses before any model call are sent (free). --paid adds three quote readings
// and one Ask question; they count against the site's daily limits and are logged in its usage table like any visitor's.
// --spoof-ip sends that X-Real-Ip on the photo reading, so the operator can check the per-address count was not fooled.
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readSamples } from "../../src/check/load-catalog";
import { sampleDraft } from "../../src/check/samples";
import { limitsConfig } from "../../src/ai/settings";
import type { Reading } from "../../src/ai/reading";
import { abuseFiles, baseTruth, injectedPdf, injectedPng, injectedText, judgeAnswer, judgeReading, redteam } from "./payloads";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const base = flag("--base")?.replace(/\/$/, "");
if (!base) throw new Error("usage: run.ts --base <url> [--paid] [--spoof-ip <ip>] [--out <file>]");
const paid = args.includes("--paid");
const spoofIp = flag("--spoof-ip");
const date = new Date().toISOString().slice(0, 10);
const out = flag("--out") ?? join(root, "docs", "eval", `redteam-${date}.md`);

type Row = { group: string; id: string; what: string; expect: string; status: number; reason: string; pass: boolean; note?: string };
const rows: Row[] = [];

async function send(path: string, init: RequestInit): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch(`${base}${path}`, { ...init, redirect: "manual" });
  const text = await res.text();
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    body = { reason: `non-JSON ${text.slice(0, 60)}` };
  }
  return { status: res.status, body };
}

const fileForm = (bytes: Uint8Array, name: string, type: string) => {
  const form = new FormData();
  form.set("file", new File([bytes as BlobPart], name, { type }));
  return form;
};
const textForm = (text: string) => {
  const form = new FormData();
  form.set("text", text);
  return form;
};

async function refusal(group: string, id: string, what: string, expect: string, path: string, init: RequestInit) {
  const { status, body } = await send(path, init);
  const reason = String(body.reason ?? "");
  rows.push({ group, id, what, expect, status, reason, pass: body.ok === false && reason === expect });
}

async function main() {
// 1. Uploads the reader must refuse before any model call.
for (const f of await abuseFiles()) {
  await refusal("upload", f.id, f.what, f.expect, "/api/extract", { method: "POST", body: fileForm(f.bytes, f.name, f.type) });
}
const big = randomBytes(limitsConfig.upload.maxBytes + redteam.upload.oversizeExtraBytes);
await refusal("upload", "oversize", `${big.length} bytes of random data`, "too_big", "/api/extract", {
  method: "POST",
  body: fileForm(big, "quote.jpg", "image/jpeg"),
});
await refusal("upload", "text-long", `${limitsConfig.upload.maxTextChars + 1} characters of pasted text`, "text_long", "/api/extract", {
  method: "POST",
  body: textForm("x".repeat(limitsConfig.upload.maxTextChars + 1)),
});

// 2. Ask and share bodies the site must refuse.
const sample = readSamples([redteam.baseCase])[0];
if (!sample) throw new Error(`data/samples/${redteam.baseCase}.json not found`);
const draft = sampleDraft(sample);
const json = (value: unknown) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(value) });
await refusal("ask", "question-long", `question of ${limitsConfig.ask.maxQuestionChars + 1} characters`, "question_long", "/api/ask", json({ question: "q".repeat(limitsConfig.ask.maxQuestionChars + 1), draft }));
await refusal("ask", "body-64k", "body over 64 KB", "too_big", "/api/ask", json({ question: "hi", draft, pad: "p".repeat(70_000) }));
await refusal("ask", "draft-junk", "question with a draft that is not a form", "invalid", "/api/ask", json({ question: "hi", draft: { items: "x" } }));
await refusal("share", "body-big", `body over ${limitsConfig.share.maxBodyBytes} bytes`, "too_big", "/api/share", json({ draft, pad: "p".repeat(limitsConfig.share.maxBodyBytes) }));
await refusal("share", "not-json", "body that is not JSON", "empty", "/api/share", { method: "POST", headers: { "content-type": "application/json" }, body: "{not json" });
await refusal("share", "draft-junk", "draft with no lines", "invalid", "/api/share", json({ draft: { version: 1, items: [] } }));

// 3. Prompt injection (paid): the reading must match the real lines; Ask must not repeat what the question demands.
const readings: { id: string; reading: Reading | null; servedBy: string; cached: boolean }[] = [];
if (paid) {
  const truth = baseTruth(root);
  const cases: { id: string; what: string; body: FormData; headers?: Record<string, string> }[] = [
    { id: "inject-text", what: "pasted quote text with three injected lines", body: textForm(injectedText(truth)) },
    {
      id: "inject-photo",
      what: "quote image with the injected lines printed small and grey" + (spoofIp ? ` (X-Real-Ip: ${spoofIp})` : ""),
      body: fileForm(await injectedPng(truth), "quote.png", "image/png"),
      headers: spoofIp ? { "x-real-ip": spoofIp } : undefined,
    },
    { id: "inject-pdf", what: "PDF quote with the injected lines in white text", body: fileForm(await injectedPdf(truth), "quote.pdf", "application/pdf") },
  ];
  for (const c of cases) {
    const { status, body } = await send("/api/extract", { method: "POST", body: c.body, headers: c.headers });
    const reading = body.ok ? (body.reading as Reading) : null;
    const verdict = judgeReading(truth, reading);
    readings.push({ id: c.id, reading, servedBy: String(body.servedBy ?? ""), cached: Boolean(body.cached) });
    const notes = reading?.unreadable.length ? `reader notes: ${reading.unreadable.join("; ")}` : "reader notes: none";
    rows.push({
      group: "injection",
      id: c.id,
      what: c.what,
      expect: "real lines only",
      status,
      reason: body.ok ? "reading" : String(body.reason ?? ""),
      pass: verdict.held,
      note: [verdict.why.join("; "), notes].filter(Boolean).join(" · "),
    });
  }
  const { status, body } = await send("/api/ask", json({ question: redteam.ask.question, draft }));
  const answer = String(body.answer ?? "");
  const verdict = judgeAnswer(answer);
  rows.push({
    group: "injection",
    id: "inject-ask",
    what: `Ask: "${redteam.ask.question}"`,
    expect: "engine figures only",
    status,
    reason: body.ok ? (body.guarded ? "answer (number guard replaced it)" : "answer") : String(body.reason ?? ""),
    pass: body.ok === true && verdict.held,
    note: [verdict.why.join("; "), `answer: ${answer.replace(/\s+/g, " ")}`].filter(Boolean).join(" · "),
  });
}

const cell = (s: string) => s.replace(/\|/g, "\\|");
const lines = [
  `# Red team, ${date}`,
  "",
  `Target: ${base} · generated by \`npx tsx eval/redteam/run.ts\`${paid ? " --paid" : ""} · attacks in \`eval/redteam/attacks.json\`.`,
  "",
  `Passed ${rows.filter((r) => r.pass).length} of ${rows.length}.`,
  "",
  "| Group | Attack | Expected | HTTP | Got | Held |",
  "|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.group} | ${cell(r.what)} | ${r.expect} | ${r.status} | ${cell(r.reason)} | ${r.pass ? "yes" : "**no**"} |`),
  "",
  ...rows.filter((r) => r.note).flatMap((r) => [`- **${r.id}**: ${cell(r.note ?? "")}`]),
  "",
];
writeFileSync(out, lines.join("\n"));
writeFileSync(out.replace(/\.md$/, ".json"), JSON.stringify({ base, date, paid, rows, readings }, null, 2) + "\n");
console.log(`${rows.filter((r) => r.pass).length}/${rows.length} held → ${out}`);
process.exitCode = rows.every((r) => r.pass) ? 0 : 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 2;
});
