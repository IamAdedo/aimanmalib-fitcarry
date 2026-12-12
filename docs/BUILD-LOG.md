# Build log

One line per slice, newest last.

- 2026-12-10: Scaffold: Next.js App Router + TypeScript strict, EN/MS message catalogs with a language switch, config files, health endpoint, ADR 0001-0014, unit and browser test setup, CI gate script.
- 2026-12-12: Language-switch redirect now refuses control characters and whitespace (open-redirect fix, unit + browser regression tests); brand link touch target raised to 44px.
- 2026-12-12: Language-switch redirect re-checks the parsed path, so dot segments (`/.//`, `/%2e//`, `/a/..//`) can no longer normalise into a scheme-relative target; regression cases added.
- 2026-12-12: First deploy to fitcarry.sasateguh.com (DNS not proxied): standalone Docker image, 1 CPU / 768 MB container, own Traefik route, deploy script with tag history and automatic rollback; generated 1200x630 link-preview card (47 KB).
- 2026-12-12: Deploy script header names the image builder without a machine-specific path.
