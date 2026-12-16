import { describe, expect, it } from "vitest";
import { asView, requestedView, stepHref } from "../src/check/steps";

// The step comes from the address alone, so a sample link opens its result without waiting for the address to be
// rewritten (the live site stayed on step 1 when that rewrite waited on a slow server).
describe("requestedView", () => {
  const ids = ["a", "b"];
  it("opens a known sample on the result, whatever ?step says", () => {
    expect(requestedView(null, "a", ids)).toBe("result");
    expect(requestedView("items", "b", ids)).toBe("result");
  });
  it("opens an unknown sample on step 1", () => {
    expect(requestedView("result", "nope", ids)).toBe("items");
  });
  it("follows ?step when there is no sample, and falls back to step 1", () => {
    expect(requestedView("home", null, ids)).toBe("home");
    expect(requestedView("result", null, ids)).toBe("result");
    expect(requestedView("elsewhere", null, ids)).toBe("items");
    expect(asView(null)).toBe("items");
  });
  it("opens the comparison for known samples, and step 1 when the address names too few", () => {
    expect(requestedView(null, null, ids, true)).toBe("compare");
    expect(requestedView("result", null, ids, false)).toBe("items");
    expect(requestedView("compare", null, ids)).toBe("compare");
  });
  it("builds the address of a step on the same page", () => {
    expect(stepHref("/check", "home")).toBe("/check?step=home");
  });
});
