import { describe, expect, it } from "vitest";
import { cueFor } from "../src/components/landing/AnchorRow";

describe("the header anchor row's scroll cue (ADR 0057)", () => {
  it("fades the end while more anchors wait to the right", () => {
    expect(cueFor(0, 700, 390)).toBe("after");
  });
  it("fades both ends in the middle of the row", () => {
    expect(cueFor(120, 700, 390)).toBe("both");
  });
  it("fades only the start once the last anchor is in view, with a pixel of rounding slack", () => {
    expect(cueFor(310, 700, 390)).toBe("before");
    expect(cueFor(309.5, 700, 390)).toBe("before");
  });
  it("fades nothing when every anchor fits", () => {
    expect(cueFor(0, 900, 900)).toBe("none");
    expect(cueFor(0, 900.6, 900)).toBe("none");
  });
});
