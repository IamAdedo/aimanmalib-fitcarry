# 0046. The sample result is sent by the server

- Status: accepted
- Date: 2026-12-16

## Context

ADR 0045 measured `/check?sample=a` at a 3.0 s Lighthouse mobile LCP, with about 1 s of render delay. The check flow
started every page from an empty form; a `?sample=<id>` address loaded the sample in an effect after hydration, so the
server sent only the step rail and the result (the largest paint, a check card) waited for the page's script.

## Decision

- `CheckFlow` takes its first draft from the address: a known `?sample=<id>` starts from that sample (`sampleDraft`),
  any other address from an empty form, as before. The step the address asks for was already `result`
  (`requestedView`), so the server now renders the verdict, the cards and the chart in the page's HTML.
- Everything after that is unchanged (ADR 0017, 0030): the effect still loads the sample in the browser, saves it to the
  tab and rewrites the address to `?step=result` with the History API. No step waits on the server.
- The result's buttons are in the HTML before React takes the page over. A tap in that short window does nothing, where
  before the buttons were not there at all. Tests that click on a sample's result wait for the rewritten address, which
  only happens once the page is live.

## Checks

- `e2e/sample.spec.ts` loads each sample with the app's script bundles blocked and finds the verdict and check cards
  (red on the old deploy for all three samples in WebKit iPhone 13 and Chromium 1440), then loads it normally and fails on
  any hydration error.
- The slow-server step test from ADR 0030 stays as it was.

## Rollback

Start the draft from `emptyDraft(catalog)` again in `CheckFlow`; the sample effect alone then fills the form, as before.
