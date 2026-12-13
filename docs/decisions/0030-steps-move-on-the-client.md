# 0030. Steps of the check move on the client

- Status: accepted
- Date: 2026-12-13

## Context
The check keeps its step in the address (`?step=items|home|result`, ADR 0017). Step buttons and the made-up sample links
called `router.push` / `router.replace`, and in the App Router each of those fetches the page from the server before the
address and `useSearchParams` change, because `/check` is rendered per request. Measured on the live site (13 Dec, WebKit
iPhone 13, host load around 27): `/check?sample=a` stayed on step 1 in 6 of 16 runs, and a tap on a sample from the
landing page took about 6 s, most of it prefetches of `/check` queued in front of the tap and then fetched again.

## Decision
- A known `?sample=<id>` opens on the result at once; the step comes from the address alone (`src/check/steps.ts`).
- Step changes use `window.history.pushState` / `replaceState`, which Next.js links to its router, so no step waits on
  the server. Writes from effects go out on the next task, because the router links the History API in an effect that
  runs after the page's own effects on the first render (seen live: `/check?sample=nope` kept its address).
- Sample links on step 1 change the address in place; links into `/check` do not prefetch.

## Evidence
- `e2e/sample.spec.ts` "a sample and the step buttons answer while the server is slow" holds every server-component
  request back 15 s; it failed in both browsers on the live site before this change.
- Depot run of the flow specs five times in WebKit, one worker, no retries (`.depot/workflows/e2e-repeat.yml`): 75 of 75.

## Rollback
Point `moveTo` in `src/components/check/CheckFlow.tsx` back at `router.push` / `router.replace`, drop `inPlace` from
`SampleChoices` and `prefetch={false}` from the links; the slow-server e2e test then has to go too.
