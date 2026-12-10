# Decisions

Short decision log. Architecture records with context and rollback live in `docs/decisions/` (ADR 0001 onward).

| ID | Date | Decision |
|---|---|---|
| D1 | 2026-12-10 | No pre-event starter template: all code is written after the event kickoff, following the rule "All project code must be written during the hackathon." The app was scaffolded by hand in this repository. |
| D2 | 2026-12-10 | Hand-rolled i18n (two JSON catalogs, one language cookie, a plain-link switch that works without JavaScript) instead of an i18n library: two locales and server rendering need nothing more. Rollback: swap `src/i18n/` for a library; catalogs keep their shape. |
| D3 | 2026-12-10 | Fonts are self-hosted from Fontsource npm packages through `next/font/local`, so builds never depend on a font CDN being reachable. |
| D4 | 2026-12-10 | `@playwright/test` is pinned to an exact version so the browser builds used in local runs and CI stay identical; upgrade deliberately. |
