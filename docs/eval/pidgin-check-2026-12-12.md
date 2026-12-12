# Pidgin spelling check, 2026-12-12

`python3 -I scripts/pidgin-check.py` at 2026-12-12 23:00 UTC, against `messages/pcm.json` of this commit.

- Pages read: 13 (https://www.bbc.com/pidgin and 12 articles linked from it). Distinct words on them: 2,566.
- Distinct words in `messages/pcm.json`: 202. Seen on BBC News Pidgin: 131.
- Not seen (71): ah, appliances, bank, batteries, battery, brand, capacity, charging, check, checked, checks, claim,
  connect, controller, copied, copy, dark, draw, everything, fitcarry, flat, fridge, grid, ibadan, installer, inverter,
  inverters, kva, kw, kwh, kwp, language, listings, lithium, maker, mix, model, motor, night, nothing, numbers, ok,
  overload, panels, pull, pump, questions, quote, rainy, rating, sample, samples, series, sizes, solar, surge, tight,
  together, total, trip, una, v, voltage, w, warranty, watts, when, wire, worst, writing, yet.

## Reading

- Every Pidgin grammar word we use (di, dis, dey, wey, wetin, fit, no fit, am, na, dem, pass,
  happun, tins, plenty) appears on the BBC pages in the same spelling.
- The words not seen are solar and unit terms (inverter, kWh), English words Pidgin uses unchanged (together, night,
  yet), place and product names, and "una" ("you", plural), which is standard Pidgin but did not occur on these 13 pages.
- No second-model reading yet: it runs when the Anthropic key is set on the server.
