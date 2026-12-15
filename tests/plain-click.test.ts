import { describe, expect, it } from "vitest";
import { isPlainClick } from "../src/check/plain-click";

const base = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

describe("isPlainClick", () => {
  it("accepts a plain primary click", () => {
    expect(isPlainClick(base)).toBe(true);
  });
  it.each([
    ["cmd", { metaKey: true }],
    ["ctrl", { ctrlKey: true }],
    ["shift", { shiftKey: true }],
    ["alt", { altKey: true }],
    ["middle button", { button: 1 }],
  ])("leaves a %s click to the browser", (_name, change) => {
    expect(isPlainClick({ ...base, ...change })).toBe(false);
  });
});
