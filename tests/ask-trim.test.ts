// Ask FitCarry answers are kept within config/limits.json ask.maxAnswerWords without cutting a figure in half (J11b).
import { describe, expect, it } from "vitest";
import { buildAskRequest, trimAnswer } from "@/ai/ask";
import { loadCatalog } from "@/check/load-catalog";
import limits from "@config/limits.json";

// The first live answer to "What would fix the night battery?" on made-up quote A (14 Dec 2026): 125 words, so the old
// word cut ended it on "The fix adds 5…".
const LIVE =
  "The night battery check fails right now. Your two batteries give 2.16 kWh you can actually use, but your nights need 5.04 kWh. " +
  "That runs your home for about 5 hours, not the 12 you need. FitCarry suggests two possible fixes. One is to keep the same 12V 200Ah " +
  "tubular batteries and use 8 instead of 2. That's 6 more, wired as 4 in series and 2 in parallel, and it adds about ₦2,280,000. " +
  "The other is to use 2 lithium (LiFePO4) batteries, each 51.2V 100Ah. Ask the installer to price that option. Either fix also clears " +
  "the voltage failure, because your 48V inverter needs 12V batteries in groups of 4. Your panels still fail separately. The fix adds " +
  "5 more 550 W panels, about ₦600,000.";

const count = (s: string) => s.trim().split(/\s+/).length;

describe("trimAnswer", () => {
  it("leaves an answer within the limit as it is", () => {
    expect(trimAnswer("  The inverter passes.  ", 120)).toBe("The inverter passes.");
  });

  it("ends a long answer at its last full sentence inside the limit", () => {
    expect(count(LIVE)).toBeGreaterThan(120);
    const out = trimAnswer(LIVE, 120);
    expect(out.endsWith("Your panels still fail separately.")).toBe(true);
    expect(out).not.toContain("…");
    expect(count(out)).toBeLessThanOrEqual(120);
  });

  it("does not take a decimal point or a price for a sentence end", () => {
    expect(trimAnswer("Usable is 2.16 kWh. Need is 5.04 kWh and more words here", 6)).toBe("Usable is 2.16 kWh.");
  });

  it("cuts words with an ellipsis when no sentence ends in the first half", () => {
    expect(trimAnswer("One. two three four five six seven eight nine ten", 8)).toBe("One. two three four five six seven eight…");
  });
});

describe("answer length in the prompt", () => {
  it("tells the model the limit from config/limits.json", () => {
    const system = String(buildAskRequest([], loadCatalog()).system);
    expect(system).toContain(`At most ${limits.ask.maxAnswerWords} words`);
    expect(system).not.toContain("{maxAnswerWords}");
  });
});
