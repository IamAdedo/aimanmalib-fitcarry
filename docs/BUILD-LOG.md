# Build log

One line per slice, newest last.

- 2026-12-10: Scaffold: Next.js App Router + TypeScript strict, EN/MS message catalogs with a language switch, config files, health endpoint, ADR 0001-0014, unit and browser test setup, CI gate script.
- 2026-12-12: Language-switch redirect now refuses control characters and whitespace (open-redirect fix, unit + browser regression tests); brand link touch target raised to 44px.
- 2026-12-12: Language-switch redirect re-checks the parsed path, so dot segments (`/.//`, `/%2e//`, `/a/..//`) can no longer normalise into a scheme-relative target; regression cases added.
- 2026-12-12: First deploy to fitcarry.sasateguh.com (DNS not proxied): standalone Docker image, 1 CPU / 768 MB container, own Traefik route, deploy script with tag history and automatic rollback; generated 1200x630 link-preview card (47 KB).
- 2026-12-12: Deploy script header names the image builder without a machine-specific path.
- 2026-12-12: Strict Content-Security-Policy with a per-request script nonce (ADR 0015); deploy script reads the image builder and alias check from host settings; link-preview card drawn in Bricolage Grotesque Bold and Atkinson Hyperlegible (51 KB). Deployed f8e09f7, end-to-end 16/16 against the live site.
- 2026-12-12: Data layer: NASA POWER irradiance for 37 cities (Lagos July 3.82, year 4.59), 28 sourced appliances, generator fuel median, NBS petrol price, all engine thresholds in `config/rules.json`, three house presets; provenance tests.
- 2026-12-12: Checking engine: carry, starting surge, night battery, panels in the dullest month, voltage match, charge controller, safety lines, warranty, payback and price metrics, with verdict, suggested fix and installer questions (EN + MS); 37 golden cases with hand calculations in `docs/ENGINE.md`.
- 2026-12-12: "Enter items yourself" flow and results page: quote lines, home (presets, appliance picker, city, night hours, grid, fuel), verdict band, eight checks with How we checked, 12-month SVG chart with table, fix, installer questions (copy / WhatsApp); answers stay in the tab (ADR 0017); `docs/DESIGN.md`. Deployed fbc33bc; end-to-end 20/20 against the live site (WebKit iPhone 13 + Chromium 1440).
- 2026-12-12: Quote reader (`src/ai/`, `POST /api/extract`): file type from bytes, PDF page and text limits, photos re-encoded to JPEG, JSON-schema output re-validated with zod, long digit runs masked, 30-day reading cache, per-visitor and USD caps with cost logged per call; prompt in `prompts/extract.md`, schema in `config/extract-schema.json`, prices checked (ADR 0003, ADR 0018). No live reading yet: the API key is not in place.
- 2026-12-12: The Price check card only appears when a part was compared with a price band built from enough dated public listings (`config/rules.json` `priceCheck.showWithoutBands`, off); "How we checked" says so (EN + MS); unit tests for hidden, shown and switched back on.
