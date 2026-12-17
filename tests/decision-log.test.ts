// The short decision log sits with the ADRs under docs/, not at the repository root.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");

describe("decision log", () => {
  it("lives at docs/DECISIONS.md and keeps its first entry", () => {
    const log = readFileSync(join(root, "docs/DECISIONS.md"), "utf8");
    expect(log).toMatch(/^# Decisions/);
    expect(log).toContain("| D1 | 2026-12-10 |");
    expect(log).toContain("docs/decisions/");
  });

  it("is not at the repository root", () => {
    expect(existsSync(join(root, "02-DECISIONS.md"))).toBe(false);
  });
});
