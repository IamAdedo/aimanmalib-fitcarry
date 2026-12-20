# Decisions

Short decision log. Architecture records with context and rollback live in `docs/decisions/` (ADR 0001 onward).

| ID | Date | Decision |
|---|---|---|
| D1 | 2026-12-10 | No pre-event starter template: all code is written after the event kickoff, following the rule "All project code must be written during the hackathon." The app was scaffolded by hand in this repository. |
| D2 | 2026-12-10 | Hand-rolled i18n (two JSON catalogs, one language cookie, a plain-link switch that works without JavaScript) instead of an i18n library: two locales and server rendering need nothing more. Rollback: swap `src/i18n/` for a library; catalogs keep their shape. |
| D3 | 2026-12-10 | Fonts are self-hosted from Fontsource npm packages through `next/font/local`, so builds never depend on a font CDN being reachable. |
| D4 | 2026-12-10 | `@playwright/test` is pinned to an exact version so the browser builds used in local runs and CI stay identical; upgrade deliberately. |
| D5 | 2026-12-12 | Data rows carry English provenance keys `source` (URL), `retrieved` (ISO date) and `readAs` (the figure as printed). Appliance load class is `continuous` or `one_at_a_time`. |
| D6 | 2026-12-12 | City list = 36 state capitals and Abuja from Wikidata, with Lagos (city) standing in for Ikeja so the city buyers name is offered. Rollback: swap the Lagos row for Ikeja and rerun `npm run data:irradiance -- ikeja`. |
| D7 | 2026-12-12 | Generator fuel use is modelled as kVA × median litres per hour per kVA at half load (Champion and Sumec Firman spec pages), not a per-size lookup: the spec pages cover too few sizes for a table. The buyer's weekly fuel spend overrides it. |
| D8 | 2026-12-12 | Duty for freezers, water dispensers and air conditioners is a stated working figure (`dutyNote`), not a sourced number: no maker publishes one for a Nigerian home. The results page will show it as an assumption. |
| D9 | 2026-12-12 | Engine readings of missing quote data (missing line = fail, unreadable value = check, unknown chemistry = lead-acid, inverter fix only upward): ADR 0016. |
| D10 | 2026-12-12 | Hand-entry flow keeps answers in the browser tab (sessionStorage), engine runs in the page, step in `?step=`: ADR 0017. Visual rules written down in `docs/DESIGN.md` from ADR 0012 (paper sheet under the night bar, verdict band as the one loud moment). |
| D11 | 2026-12-12 | Quote reader input checks, cache and spend accounting (photo long edge 2576 px, cache hits free, fallback priced per attempt, build spend outside the daily cap): ADR 0018. |
| D12 | 2026-12-13 | Steps of the check move on the client (History API, sample opens on its result from the address, no prefetch into /check): ADR 0030. |
| D13 | 2026-12-16 | Compare quotes: one home, up to three quotes, kept in the browser tab; the checks decide which does best, never the price: ADR 0043. |
| D14 | 2026-12-16 | Demo film: every voice line says quotation, plural too; two takes made again, film still 112.5 s: ADR 0044. |
| D15 | 2026-12-16 | Red team as a script against the live site, hardening headers from config, gitleaks baseline instead of rewriting history, WebP copies of the landing pictures: ADR 0045. |
| D16 | 2026-12-16 | A sample's result is rendered by the server from the address, steps stay client state: ADR 0046. |
| D17 | 2026-12-16 | "How it works" shows a real screen for every step; landing text at least 16 px and 75 characters a line: ADR 0047. |
| D18 | 2026-12-16 | "What you get" shows three large pieces of one result with numbered notes; month letters in the year chart readable on phones: ADR 0048. |
| D19 | 2026-12-17 | The result answers first: verdict, reason, fix, installer questions, then the checks that need a look; passed checks and the year chart folded: ADR 0056. |
| D20 | 2026-12-17 | The decision log lives at `docs/DECISIONS.md` with the ADRs, not at the repository root, so the root holds only what a reader or the build needs. Rollback: `git mv docs/DECISIONS.md` back to the root. |
| D21 | 2026-12-20 | The hero's "Try a sample" plays the hero sample inside the phone (`src/components/landing/HeroTry.tsx`): lines, three totals, then the verdict band and the first check, rendered with the result page's own card. The result is worked out on the server by the engine `/check?sample=<id>` uses (`hero-try.ts`) and passed as props; no request, no AI. The link keeps `href={sampleHref}`, so no JavaScript, a modified click or the closing call's button still opens the full check. Before a press nothing is drawn over the screenshot. Step times in `config/landing.json` `heroTry.stepMs`; reduced motion goes straight to the result. Rollback: revert the commit; the static `DeviceFrame` returns. |
