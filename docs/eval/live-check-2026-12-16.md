# The live site after the 16 December deploy

https://fitcarry.sasateguh.com was running commit `eaf4260` (`/api/health`) when these were run, between 02:11 and
02:18 UTC, in WebKit with an iPhone 13 profile unless stated.

| What | Answer | Time | Cost |
|---|---|---|---|
| "Try ours" on step 1 | HTTP 200, 4 lines, total ₦1,800,000, from the reader's saved reading of the same photo (`cached: true`) | 5.5 s | $0 |
| A new made-up quote photo (Abuja, 3.5 kVA 24 V) | HTTP 200, read by `claude-opus-5-5`, 4 lines with the printed line totals, total ₦1,644,000 | 15.3 s | $0.0391 |
| Ask: "What if I add a 1 HP AC?" under sample A | HTTP 200, `guarded: false`, "Apply this change" offered | 10.5 s | $0.0451 |

None of the three pages had a side scroll or a browser error. The times include a 1 to 1.5 s wait before the picture was
taken. The browser tests (`e2e/`, WebKit iPhone 13 and Chromium 1440) ran against the live site with the AI answers
replaced by fixed ones: 99 passed, 1 skipped.

## What the AI has cost, and what stops it

The site's own usage table holds $1.8777 in total since 12 December, $0.7790 of it from build runs. The limits in
`config/limits.json` are $3 a day and $40 in total until 31 January 2027, so $38.12 is left.

The daily limit is not the total divided by the days: $3 on each of the 47 days from 16 December would be $141. It is
there so that one busy day cannot use everything. The $40 is the limit that holds: `checkAllowance` in
`src/ai/limits.ts` adds up the whole table before each reading or question and refuses once $40 is reached
(`tests/limits.test.ts`). After that, the samples, typed quotes and every check still work, because they do not use AI.
Spread evenly, what is left allows about $0.81 a day, or about 20 photos at the cost above.

Counted again with `npm run usage:count` after adding this run to `data/own-runs.json`: no quote reading, question or
share link from outside our own runs and the made-up samples.
