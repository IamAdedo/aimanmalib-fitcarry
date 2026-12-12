# 0015. Content-Security-Policy with a per-request script nonce

- Status: accepted
- Date: 2026-12-12

## Context
The product spec asks for a strict CSP. The app shows text that came from an uploaded quote and from a model, so a
script-injection bug must not be able to run code. Next.js adds its own inline scripts (the React Server Components payload),
so `script-src 'self'` alone would break hydration. Pages already render per request (the language comes from a cookie),
so a nonce costs no static caching we have today.

## Decision
- `src/proxy.ts` creates a fresh nonce for every page request and sends `Content-Security-Policy`; Next.js stamps the
  nonce on its inline scripts.
- The directives live in `config/security.json`: `default-src 'self'`, `script-src 'self' 'nonce-…' 'strict-dynamic'`,
  `img-src 'self' data: blob:`, `font-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`, `frame-ancestors 'none'`.
- `style-src` keeps `'unsafe-inline'`: brand colours are set as CSS variables in a `style` attribute, and React writes
  inline style attributes, which a nonce cannot cover. No script can run through this.
- `'unsafe-eval'` is added only under `next dev`.
- API routes, static files, `robots.txt`, the icon and the preview card skip the proxy.

## Consequences
- Any third-party script, font or image host must be added to `config/security.json` before it will load.
- An end-to-end test asserts the header and that the home page logs no CSP violations.

## Rollback
Delete `src/proxy.ts` and `config/security.json` and redeploy; pages render as before without the header.
