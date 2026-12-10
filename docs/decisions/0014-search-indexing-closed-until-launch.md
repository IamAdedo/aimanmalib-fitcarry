# 0014. Search indexing closed until launch day

- Status: accepted
- Date: 2026-12-10

## Context
The site is live during the build. It should not be indexed before launch, but link previews (WhatsApp, Facebook, X) must keep
working, and those crawlers obey `robots.txt`.

## Decision
- Send `X-Robots-Tag: noindex` and a robots meta `noindex` while `config/site.json` `seo.index` is `false`.
- `robots.txt` never contains `Disallow: /`.
- On launch day `seo.index` is switched to `true` and the site is redeployed.

## Consequences
- Pages can be shared and previewed during the build without appearing in search results.

## Rollback
Set `seo.index` back to `false` and redeploy.
