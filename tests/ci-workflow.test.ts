// The public CI (.github/workflows/ci.yml) runs the same lint, type and unit commands as the Depot gate, with no
// secrets and no browser tests (ADR 0037). This test fails when the workflow drifts from the gate or from .nvmrc,
// asks for a secret, or starts running the browser suite.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import pkg from "../package.json";

const root = process.cwd();
const read = (file: string) => readFileSync(join(root, file), "utf8");
const ci = read(".github/workflows/ci.yml");
const gate = read("scripts/gerbang-ujian.sh");

describe("public CI workflow", () => {
  it("runs on push, pull requests and by hand", () => {
    for (const event of ["push:", "pull_request:", "workflow_dispatch:"]) expect(ci).toContain(`  ${event}`);
  });

  it("takes the Node version from .nvmrc", () => {
    expect(ci).toContain("node-version-file: .nvmrc");
    expect(ci).not.toMatch(/node-version:\s/);
  });

  it("runs the gate's lint, type and unit commands", () => {
    expect(pkg.scripts.lint).toBeTruthy();
    expect(pkg.scripts.typecheck).toBeTruthy();
    for (const cmd of ["npm run -s lint", "npm run -s typecheck", "npx vitest run --reporter=dot"]) {
      expect(gate).toContain(cmd);
      expect(ci).toContain(`- run: ${cmd}`);
    }
    expect(ci).toContain("- run: npm ci");
  });

  it("uses no secrets and no browser tests", () => {
    expect(ci).not.toMatch(/secrets\./);
    expect(ci).not.toMatch(/playwright|test:e2e/);
  });

  it("only reads the repository", () => {
    expect(ci).toMatch(/permissions:\n\s+contents: read/);
  });

  it("shows its status badge in the badge row of both READMEs", () => {
    const url = "https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml";
    for (const file of ["README.md", "README.ms.md"]) {
      const head = read(file).split("\n").slice(0, 6);
      const row = head.find((line) => line.includes("img.shields.io/badge/Zura"));
      expect(row, file).toBeDefined();
      expect(row, file).toContain(`<a href="${url}"><img src="${url}/badge.svg?branch=main"`);
    }
  });
});
