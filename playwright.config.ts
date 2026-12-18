import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3417);
const baseURL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${port}`;
// Against the live site a page loads over the network before React marks it ready (measured 3.7–6.3 s on 14 Dec on a
// loaded host), so web-first checks get longer than the local 5 s default; the test timeout grows with them.
const remote = Boolean(process.env.E2E_BASE_URL);

export default defineConfig({
  testDir: "e2e",
  timeout: remote ? 60_000 : 30_000,
  expect: { timeout: remote ? 15_000 : 5_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "dot" : "list",
  // The service worker (ADR 0065) would answer requests before page.route sees them; e2e/offline.spec.ts turns it on.
  use: { baseURL, trace: "off", serviceWorkers: "block" },
  projects: [
    { name: "webkit-iphone13", use: { ...devices["iPhone 13"] } },
    { name: "chromium-1440", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npx next start -p ${port} -H 127.0.0.1`,
        url: `${baseURL}/api/health`,
        reuseExistingServer: false,
        // Shows "Read my quote" without a key; e2e/reader.spec.ts answers /api/extract with a fixture (src/ai/available.ts).
        env: { FITCARRY_READER: "on" },
        timeout: 60_000,
      },
});
