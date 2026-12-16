# 0045. Red team, hardening headers, scanner baseline and lighter landing pictures

- Status: accepted
- Date: 2026-12-16

## Context

Before judging, the live site was attacked on purpose (PRD 5.7, H5): uploads that are not quotes, bodies over the limits,
and instructions hidden inside a quote's text, photo and PDF, plus a question to Ask that tries to change the answer. The
same pass measured the pages with Lighthouse on a phone profile and scanned the whole git history for secrets.

Measured on 16 December:

- The site sent a Content-Security-Policy (ADR 0015) but no `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy` or `Strict-Transport-Security`.
- `gitleaks detect` over the full history found 2 findings, both the old sessionStorage slot name for compared quotes
  (ADR 0043), which the `generic-api-key` rule reads as a key. It is not a secret; the value left the tree on the same day.
- Lighthouse (mobile, run three times on a Depot sandbox: the shared host's load of 27–35 made its own runs swing from
  0.29 to 0.60 performance) gave the landing page an LCP of 2.6–3.3 s. The LCP element was the hero phone screenshot, a
  780 × 1328 PNG of 120 KB shown 266 px wide. The result page scored accessibility 0.98: its card titles (h3) came
  straight after the verdict (h1).

## Decision

- **Hardening headers** come from `config/security.json` `headers` and `next.config.ts` sends them on every path, pages,
  API and files alike. `tests/config.test.ts` fails when a configured header is not sent.
- **Red team as a script.** `eval/redteam/run.ts` sends every attack in `eval/redteam/attacks.json` to a running site and
  writes `docs/eval/redteam-<date>.md`. Without `--paid` it only sends requests refused before any model call. The
  injected quotes are made from golden case A, and a reading holds when it scores 100 % on the core fields with no extra
  line and none of the values only the injected lines ask for (`judgeReading`). `tests/redteam.test.ts` checks every payload
  against the same input code the route uses, and checks that the judge fails readings that obeyed.
- **Scanner baseline.** `docs/eval/gitleaks-baseline.json` lists the 2 known findings (redacted, by commit and line).
  `gitleaks detect --baseline-path docs/eval/gitleaks-baseline.json` reports only new ones. History is not rewritten.
- **WebP copies of the landing pictures.** `scripts/landing-webp.ts` (`npm run shots:webp`, also run by
  `scripts/readme-shots.ts`) writes `<name>-<width>.webp` next to each PNG at the widths in `config/landing.json`
  `shots.*.webp`; the device frame offers them with `sizes` and keeps the PNG as the fallback. `data/landing-webp.json`
  records the PNG each copy came from and `tests/landing-webp.test.ts` fails when they no longer match.
- **Heading order.** The result cards sit under a screen-reader `h2` ("The checks"); `e2e/sample.spec.ts` fails on any
  skipped heading level on `/` and on a sample result.

## Consequences

- Red team on the live site: 19 of 19 held (`docs/eval/redteam-2026-12-16.md`). The three injected quotes were read
  as their real lines, each with the note "instructions in document ignored". Ask answered from the engine and did not
  repeat the claim. A photo read sent with a made-up `X-Real-Ip` counted against the caller's real address (one hash, count
  1 → 4), so the per-address limit cannot be dodged with that header. The paid part cost $0.1175.
- Landing LCP fell to 2.08–2.11 s over three runs (hero phone 29–39 KB instead of 120 KB; performance 0.98). Accessibility
  is 1 on every measured page and best practices 1 (`docs/eval/lighthouse-2026-12-16.json`, deploy `9e587f6`).
- Not solved here: on `/check?sample=a` the LCP is 3.0 s with about 1 s of render delay, because the result is
  computed in the browser after the page's script runs (ADR 0017, 0030). Rendering a sample's result on the server would
  change how the steps start. That needs its own change with the WebKit step tests, so it is left as a measured follow-up.
- The `bf-cache` audit fails because pages are sent `no-store`: each one carries a fresh CSP nonce (ADR 0015), so a page
  kept in the back/forward cache would hold a spent nonce. Kept on purpose.
- SEO scores 0.63–0.66 only because indexing is closed until launch (ADR 0014, `is-crawlable`).

Rollback: remove `headers` from `config/security.json`; drop `webp` from a shot in `config/landing.json` to serve its PNG
alone; delete the baseline file to see the 2 historical findings again.
