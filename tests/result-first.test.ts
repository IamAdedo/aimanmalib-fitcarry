// The result answers first (ADR 0056): the cards that need a look come first, worst first, led by the verdict's own
// reason; everything else is folded, and no card and none of the engine's checks is lost between the two.
import { describe, expect, it } from "vitest";
import { runCheck } from "@/engine";
import { toEngineInput } from "@/check/draft";
import { loadCatalog } from "@/check/load-catalog";
import { sampleDraft } from "@/check/samples";
import { CARDS, cardViews, leadCard, splitCards, worst, type CardView } from "@/check/present";

const catalog = loadCatalog();
const severity = (c: CardView) => ["na", "info", "pass", "question", "warn", "tight", "fail"].indexOf(c.status === "check" ? "warn" : c.status);

describe("answer-first result", () => {
  it.each(catalog.samples.map((s) => [s.id, s] as const))("sample %s: needs-a-look first, worst first, nothing lost", (_, sample) => {
    const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
    const cards = cardViews("en", result);
    const { look, fine } = splitCards(cards);

    expect([...look, ...fine].map((c) => c.id).sort()).toEqual(cards.map((c) => c.id).sort());
    expect(look.every((c) => c.tone === "fail" || c.tone === "warn")).toBe(true);
    expect(fine.every((c) => c.tone === "pass" || c.tone === "neutral")).toBe(true);
    for (let i = 1; i < look.length; i++) expect(severity(look[i - 1]!)).toBeGreaterThanOrEqual(severity(look[i]!));
    // The card that names the verdict's reason opens the list.
    const top = leadCard(cards);
    if (look.length) expect(look[0]).toBe(top);
    // A failing verdict always keeps something open to read.
    if (result.verdict === "dont_pay_yet") expect(look.some((c) => c.tone === "fail")).toBe(true);
  });

  it("every engine check still has a card to be read in", () => {
    const sample = catalog.samples[0]!;
    const result = runCheck(toEngineInput(sampleDraft(sample), catalog));
    const shown = Object.values(CARDS).flat();
    expect(shown.sort()).toEqual(Object.keys(result.checks).sort());
    expect(shown).toHaveLength(11);
  });

  it("keeps page order among cards of the same status", () => {
    const card = (id: CardView["id"], status: CardView["status"]): CardView => ({ id, status, tone: status === "fail" ? "fail" : "warn", text: "", notes: [] });
    const { look } = splitCards([card("carry", "warn"), card("surge", "fail"), card("panels", "warn"), card("voltage", "fail")]);
    expect(look.map((c) => c.id)).toEqual(["surge", "voltage", "carry", "panels"]);
    expect(worst(look.map((c) => c.status))).toBe("fail");
  });
});
