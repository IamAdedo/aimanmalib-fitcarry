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
});
