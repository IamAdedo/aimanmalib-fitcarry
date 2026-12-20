# The live site after the 20 December deploy

https://fitcarry.sasateguh.com was running commit `c1ff91a` (`/api/health`, tag `c1ff91a-202612200710`, read three times
10 s apart) when these were run, between 07:13 and 07:26 UTC. This is the first deploy with the landing page's "Try a
sample" run inside the phone (`1a6b35a`, `df4ba6c`).

## The judge's path, in WebKit on an iPhone 13

`scripts/live-flow.ts` clicks through the path a judge takes and records every page error and console error on the way.
Second full run, 07:25 UTC:

| Step | Answer | Time |
|---|---|---|
| Landing page | loaded | 4.4 s |
| "Try a sample" | sample A played inside the phone, "Open the full check" shown | 5.7 s |
| "Open the full check" | `/check`, heading "Don't pay yet" | 2.5 s |
| Ask: "What if I add a 1 HP AC?" | HTTP 200, `guarded: false`, answer shown | 8.4 s |
| "Make a share link" | `/s/…` link made | 2.0 s |
| The share link opened | read-only note, heading "Don't pay yet" | 2.5 s |

Page errors: 0. Console errors: 0. No page scrolled sideways.

## Browser tests against the live site

`e2e/sample.spec.ts`, `share.spec.ts`, `ask.spec.ts`, `home.spec.ts` and `result-first.spec.ts` in WebKit (iPhone 13),
with Ask's answers replaced by fixed ones: 45 passed, 1 skipped.

## What the AI has cost

The two Ask answers above cost $0.0947 together (usage table, 07:24 and 07:25 UTC). The table holds $2.7672 in total
since 12 December; the limit in `config/limits.json` is $40.

Counted again with `npm run usage:count` after adding these minutes, the 0.2.1 picture retake (04:10 UTC) and the house
review of 19 December (16:17 UTC) to `data/own-runs.json`: no quote reading, question or share link from outside our own
runs and the made-up samples.

## The hero sample run inside the phone (10:04 UTC)

Against the live site (`/api/health` = `c1ff91a-202612200710`; the commits after it change no shipped code), in WebKit on an
iPhone 13: `e2e/home.spec.ts` "the hero sample button plays sample A inside the phone" and "the closing call's sample
button … reduced motion" with `E2E_BASE_URL` set to the live site: 2 passed. A second run in light and dark tapped
Try a sample and waited for the verdict inside the phone: the address stayed `/`, sideways overflow 0, and 0 page or
console errors in both. Link previews for the home page pass (og:image 49 KB). The run reads only made-up sample A, which the
usage count already leaves out.
