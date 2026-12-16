# 0041 Judging-week limits

Status: accepted (2026-12-16)

Builds on 0018 (quote reader limits and cache).

## Context

Judges and visitors from the X post will try the quote reader and Ask FitCarry in the same few days. With $3 a day,
a handful of fresh photos and Ask questions can use up the day before noon in Nigeria, and a visitor who tries the
made-up quote, two of their own photos and a few retries reaches 6 reads quickly. The live spend so far is $1.88 of $40
(`docs/eval/live-check-2026-12-16.md`).

## Decision

- `config/limits.json` `costUsd.daily` goes from 3 to 8, and `perIpPerDay.extract` from 6 to 10.
- `costUsd.total` stays at 40, so the most FitCarry can ever spend does not change; the code checks the total before
  every call. `perIpPerDay.ask` and `share` stay as they are.
- Reaching the day's cap or a visitor's reads shows the same message as before ("come back tomorrow", manual entry and
  every check still work), not an error. `tests/limits.test.ts` holds the values and that mapping.

## Going back

Set `costUsd.daily` to 3 and `perIpPerDay.extract` to 6 in `config/limits.json`, update the two numbers in
`tests/limits.test.ts`, and deploy. No data changes.
