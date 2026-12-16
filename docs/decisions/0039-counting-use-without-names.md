# 0039 Counting use of the live site without naming anyone

Status: accepted (2026-12-16)

Builds on 0018 (reader limits and cache) and 0022 (share links).

## Context

We want to say how many people tried FitCarry on their own quotes, and only if it is true. The site has no accounts
and no analytics. Its database holds a cost row for each model call, saved readings and share links. Address hashes are
salted per day and deleted the next day, so they cannot tell our own visits from anyone else's afterwards.

## Decision

- `npm run usage:count -- <path to fitcarry.db>` (`scripts/usage-count.ts`) opens the database read-only, copies it to a
  temporary folder, counts there and prints totals as JSON. It never prints quote text, prices, share ids or hashes.
- Each event falls in one group: our own runs (build runs, and the windows in `data/own-runs.json`), a made-up sample,
  or `outside`, which is what we cannot explain as ours. For outside share links it also gives the engine's answer, the
  state picked in the form and the day.
- The state picked in the form is not where the visitor is. The site does not record a country, so `outside` alone is
  never written as "people in Nigeria"; that needs somebody to say so, for example in a reply to our post.
- A public text carries a use count only when `outside` is at least 1, with the date and the number the script printed.
  While it is 0, the texts make no claim about use.
- Every run of ours with Ask, or with a quote that is not a made-up sample, adds a window to `data/own-runs.json`.

## What the count misses

Checks finished in the browser without the reader, Ask or a share link; a repeat of a photo or text already read;
share links past their keeping time; and a visitor who came inside one of our windows. All of these make it too low.

## Way back

Delete `scripts/usage-count.ts`, `data/own-runs.json`, `tests/usage-count.test.ts` and the `usage:count` line in
`package.json`. The site does not use any of them.
