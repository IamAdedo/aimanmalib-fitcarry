# 0065. Pages opened once work again without a connection

Status: accepted (2026-12-18)

## Context

FitCarry is used on a phone while a quote is on the table, often where the connection comes and goes. Until now a
dropped connection gave the browser's own error, even for a result the visitor had just looked at. The checks run in
the browser on data the page already carries (ADR 0046), so a kept copy of the page and its scripts is all a result
needs; reading a quote photo and Ask FitCarry still need the server.

## Decision

- A small service worker, `/sw.js`, written in `src/offline/worker.ts` (no new package: two functions and about a
  hundred lines; `serwist` was weighed and left out because it adds a build step for the same three rules). The route
  `src/app/sw.js/route.ts` sends it with `Cache-Control: no-store`, so a phone takes a new deploy's worker at once.
- Pages (navigations) go to the network first; a good answer is kept and the kept copy is shown when the network
  fails: the same address first, then the same path with any query (`/check?step=result` reads the draft the browser
  already holds), then `/offline`. Scripts, style sheets, fonts and pictures under the `files` paths are kept on first
  use and answered from the copy after that (their names change when their content does).
- When the worker installs it fetches `/`, `/check` and `/offline` with the scripts each names, so the check opens
  offline even before it was visited.
- The API and `/sw.js` itself always go to the network. Nothing is sent anywhere new; the copies stay in the browser.
- Each deploy has its own caches (named after the commit); the worker removes the earlier deploy's when it takes over.
- `/offline` says the page was not opened on this phone yet, what still works, and what needs a connection, in
  English and Malay; "Try again" reloads the address.
- Settings live in `config/offline.json`: which pages to fetch at install, the fallback, the paths kept or left alone,
  and how many pages and files to keep. `worker-src 'self'` joins the content security policy (`'strict-dynamic'`
  would otherwise refuse a same-origin worker).
- The worker registers in production builds only. Browser tests block service workers (`playwright.config.ts`) so
  `page.route` keeps seeing every request; `e2e/offline.spec.ts` turns them on.

## Checks

`tests/offline.test.ts` runs the worker against a stand-in browser: install keeps the check, its scripts and the
offline page; with the network off the check opens from the copy, an unopened page gets the offline page, and the API
is left to the network; an earlier deploy's caches go; `pagesMax` holds. `e2e/offline.spec.ts` opens a sample result
online in WebKit (iPhone 13) and Chromium, turns the connection off, reloads it, then opens a page never visited.

## Rollback

Set `enabled` to `false` in `config/offline.json` and deploy: pages stop registering the worker. To remove workers
already installed, replace `src/offline/worker.ts` with one that calls `self.registration.unregister()` on activate.
