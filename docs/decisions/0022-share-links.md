# 0022 Share links: the buyer's answers under a random id, the result worked out again on every view

Status: accepted (2026-12-12)

## Context

A buyer in Nigeria rarely decides on a solar quote alone. PRD 5.6 asks for a "Share" button that sends a read-only copy of
the result to family on WhatsApp, with a link preview that shows the verdict. ADR 0002 already keeps share links in
SQLite for 30 days; ADR 0014 keeps link-preview crawlers allowed.

## Decision

- `POST /api/share` takes the tab's answers (the same `Draft` as Ask, checked by the shared zod schema
  `src/check/draft-schema.ts`). Only a form the result page could show is stored (`readyForResult`).
- What is stored (`src/share/store.ts`, table `share`): the answers the engine reads and the language the link was made
  in. The schema drops everything else, so the words read from a quote photo (`read.source`) and form keys never reach
  the database. Free text the buyer typed (an "other" line's label, an appliance's name) has runs of
  `maskDigitsAtLeast` digits masked, as for reader output.
- The result is not stored. `/s/<id>` and its card run the same engine on the stored answers, so a shared page is never
  a different verdict from what the same answers give in the form.
- Ids are 10 characters (`config/limits.json share.idChars`) from a 57-letter alphabet without look-alike characters,
  drawn with `crypto.randomInt`. Links live `retentionDays.share` days; expired rows are deleted when a new link is made,
  and an expired or unknown id shows a plain "This link does not open any more" page (HTTP 404) with a way to start a check.
- Per-IP limit `perIpPerDay.share` (30) uses the existing hashed-IP counter; no AI is called, so no cost cap applies.
- `/s/<id>` is always `noindex, nofollow`, whatever `seo.index` says: it is somebody's own quote. Robots.txt stays open so
  WhatsApp, X and Facebook can fetch the card.
- The card (`/s/<id>/opengraph-image`, 1200 × 630 PNG) shows the verdict band in its colour, the quote total and city,
  and the three cards that most need a look, in the language the link was made in. Fonts are the site's own (`src/og/fonts.ts`).
- The page itself follows the viewer's language cookie, like every other page.

## Consequences

- A rules or data change after a link was made changes what the link shows. That is intended: the page is "these answers,
  checked today", and the note on the page says when the link was made.
- Sharing works without an API key and without AI.

## Rollback

Remove `ShareBlock` from `src/components/check/CheckFlow.tsx` and the `src/app/s` and `src/app/api/share` folders. The
`share` table can stay; nothing else reads it.
