import { describe, expect, it } from "vitest";
import { clearOfBar } from "@/check/clear-of-bar";

const bar = { top: 700, bottom: 772 };

describe("clearOfBar", () => {
  it("scrolls a field that sits under the stuck bar up past it, with the gap", () => {
    expect(clearOfBar({ top: 680, bottom: 728 }, bar, true, 12)).toBe(40);
  });
  it("leaves a field that already clears the bar alone", () => {
    expect(clearOfBar({ top: 600, bottom: 680 }, bar, true, 12)).toBe(0);
  });
  it("does nothing when the bar is not stuck (desktop)", () => {
    expect(clearOfBar({ top: 680, bottom: 728 }, bar, false, 12)).toBe(0);
  });
  it("brings up a field that is below the screen, behind the stuck bar", () => {
    expect(clearOfBar({ top: 780, bottom: 820 }, bar, true, 12)).toBe(132);
  });
  it("never pushes a tall field's top off the screen", () => {
    expect(clearOfBar({ top: 100, bottom: 900 }, bar, true, 12)).toBe(88);
  });
});
