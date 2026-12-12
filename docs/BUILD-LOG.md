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
