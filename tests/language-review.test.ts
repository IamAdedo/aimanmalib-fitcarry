// Second reading of the partial languages (ADR 0035) with a fake fetch: what is sent, which findings are kept, the
// report and --apply. No network call is made.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import ha from "@messages/ha.json";
import { applyFixes, items, languageConfig, parseReview, report, reviewLocale, systemPrompt, type Fetch } from "../eval/languages/review";
import en from "@messages/en.json";

const root = join(__dirname, "..");

function keyedFetch(status: number) {
  const headers: Record<string, string>[] = [];
  const fetch: Fetch = async (_url, init) => {
    headers.push(init.headers);
    return { ok: status === 200, status, json: async () => ({ choices: [{ message: { content: '{"findings": [], "summary": "ok"}' } }] }) };
  };
  return { fetch, headers };
}

function fakeFetch(answer: (sent: { key: string; text: string }[]) => string, status = 200) {
  const seen: { url: string; body: { model: string; stream: boolean; messages: { role: string; content: string }[] } }[] = [];
  const fetch: Fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    seen.push({ url, body });
    const sent = JSON.parse(body.messages[1].content);
    return {
      ok: status === 200,
      status,
      json: async () => ({ model: `${body.model}-served`, choices: [{ message: { content: answer(sent) } }], usage: { prompt_tokens: 2100, completion_tokens: 400 } }),
    };
  };
  return { fetch, seen };
}

describe("language second reading", () => {
  it("lists every config locale with a language name and a spelling source", () => {
    for (const locale of languageConfig.locales) {
      const lang = (languageConfig.languages as Record<string, { name: string; spelling: string }>)[locale];
      expect(lang?.name, locale).toBeTruthy();
      expect(lang?.spelling, locale).toMatch(/https:\/\//);
    }
  });

  it("sends each string beside its English source, stream false, with the named model and the language in the prompt", async () => {
    const { fetch, seen } = fakeFetch(() => '{"findings": [], "summary": "Reads well."}');
    const run = await reviewLocale({ root, locale: "ha", model: "some-model", fetch });
    expect(run.ok).toBe(true);
    expect(seen[0]!.url).toBe(languageConfig.endpoint);
    expect(seen[0]!.body.stream).toBe(false);
    expect(seen[0]!.body.model).toBe("some-model");
    expect(seen[0]!.body.messages[0]!.content).toContain("Hausa");
    expect(seen[0]!.body.messages[0]!.content).not.toMatch(/\{language\}|\{spelling\}/);
    const sent = JSON.parse(seen[0]!.body.messages[1]!.content) as { key: string; en: string; text: string }[];
    expect(sent.length).toBe(items(en, ha).length);
    expect(sent.find((s) => s.key === "verdict.dont_pay_yet")).toEqual({ key: "verdict.dont_pay_yet", en: en.verdict.dont_pay_yet, text: ha.verdict.dont_pay_yet });
    if (run.ok) {
      expect(run.servedBy).toBe("some-model-served");
      expect(run.usage).toEqual({ prompt: 2100, completion: 400 });
    }
  });

  it("keeps a finding that quotes the string and keeps its placeholders; drops the rest", async () => {
    const answer = JSON.stringify({
      summary: "Mostly clear.",
      findings: [
        { key: "verdict.dont_pay_yet", problem: "unnatural", current: "tukuna", suggestion: "yanzu", why: "Reads better." },
        { key: "verdict.looks_right", problem: "meaning", current: "not in the string", suggestion: "x", why: "?" },
        { key: "questions.nightBattery.short", problem: "meaning", current: "{usableKwh}", suggestion: "{other}", why: "?" },
        { key: "no.such.key", problem: "meaning", current: "a", suggestion: "b", why: "?" },
      ],
    });
    const { fetch } = fakeFetch(() => "Here it is:\n```json\n" + answer + "\n```");
    const run = await reviewLocale({ root, locale: "ha", model: "m", fetch });
    if (!run.ok) throw new Error(run.reason);
    expect(run.findings.map((f) => f.fixed)).toEqual(["Kada ka biya yanzu"]);
    expect(run.dropped).toHaveLength(3);
    const fixed = applyFixes(ha, run.findings) as typeof ha;
    expect(fixed.verdict.dont_pay_yet).toBe("Kada ka biya yanzu");
    expect(ha.verdict.dont_pay_yet).not.toBe("Kada ka biya yanzu");
    const md = report([run, { ok: false, locale: "yo", reason: "HTTP 502" }], "m", new Date("2026-12-14T12:00:00Z"), false);
    expect(md).toContain("## Hausa (`ha`)");
    expect(md).toContain("2100 prompt and 400 completion tokens");
    expect(md).toContain("| `verdict.dont_pay_yet` | unnatural | tukuna | yanzu |");
    expect(md).toContain("## Yoruba (`yo`): not read");
    expect(md).toContain("not applied");
  });

  it("reports an HTTP error or a reply without JSON as not read", async () => {
    expect((await reviewLocale({ root, locale: "ig", model: "m", fetch: fakeFetch(() => "", 502).fetch })).ok).toBe(false);
    expect((await reviewLocale({ root, locale: "ig", model: "m", fetch: fakeFetch(() => "I cannot help.").fetch })).ok).toBe(false);
    expect(parseReview('{"summary": "x"}')).toBeNull();
  });

  it("sends the router key as a Bearer token only when one is given", async () => {
    const keyed = keyedFetch(200);
    expect((await reviewLocale({ root, locale: "ha", model: "m", apiKey: "test-key", fetch: keyed.fetch })).ok).toBe(true);
    expect(keyed.headers[0]!.authorization).toBe("Bearer test-key");
    const bare = keyedFetch(200);
    await reviewLocale({ root, locale: "ha", model: "m", fetch: bare.fetch });
    expect(bare.headers[0]).not.toHaveProperty("authorization");
    expect(bare.headers[0]!["content-type"]).toBe("application/json");
  });

  it("names the key variable when the router answers 401 or 403", async () => {
    expect(languageConfig.keyEnv).toMatch(/^[A-Z][A-Z0-9_]+$/);
    const none = await reviewLocale({ root, locale: "yo", model: "m", fetch: keyedFetch(401).fetch });
    expect(none.ok ? "" : none.reason).toBe(`HTTP 401: the router wants a key; set ${languageConfig.keyEnv}`);
    const refused = await reviewLocale({ root, locale: "yo", model: "m", apiKey: "k", fetch: keyedFetch(403).fetch });
    expect(refused.ok ? "" : refused.reason).toContain(`refused the key in ${languageConfig.keyEnv}`);
    const other = await reviewLocale({ root, locale: "yo", model: "m", fetch: keyedFetch(502).fetch });
    expect(other.ok ? "" : other.reason).toBe("HTTP 502");
  });

  it("fills the prompt template with the language and its spelling source", () => {
    expect(systemPrompt("{language} / {spelling} / {language}", { name: "Igbo", spelling: "BBC" })).toBe("Igbo / BBC / Igbo");
  });
});
