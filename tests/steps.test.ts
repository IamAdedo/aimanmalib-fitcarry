import { describe, expect, it } from "vitest";
import { asStep, requestedStep, stepHref } from "../src/check/steps";

// The step comes from the address alone, so a sample link opens its result without waiting for the address to be
// rewritten (the live site stayed on step 1 when that rewrite waited on a slow server).
describe("requestedStep", () => {
  const ids = ["a", "b"];
  it("opens a known sample on the result, whatever ?step says", () => {
    expect(requestedStep(null, "a", ids)).toBe("result");
    expect(requestedStep("items", "b", ids)).toBe("result");
  });
  it("opens an unknown sample on step 1", () => {
    expect(requestedStep("result", "nope", ids)).toBe("items");
  });
  it("follows ?step when there is no sample, and falls back to step 1", () => {
    expect(requestedStep("home", null, ids)).toBe("home");
    expect(requestedStep("result", null, ids)).toBe("result");
    expect(requestedStep("elsewhere", null, ids)).toBe("items");
    expect(asStep(null)).toBe("items");
  });
  it("builds the address of a step on the same page", () => {
    expect(stepHref("/check", "home")).toBe("/check?step=home");
  });
});
