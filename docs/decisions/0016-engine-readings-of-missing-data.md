# 0016. How the engine reads missing or unusual quote data

- Status: accepted
- Date: 2026-12-12

## Context
The product spec gives the formulas and thresholds for every check (see `docs/ENGINE.md`), but quotes from real installers
leave things out: a quantity the reader could not see, a battery with no chemistry, no inverter line at all. The spec names
these edge cases without saying how each should grade.

## Decision
- **Missing line versus unreadable value.** A missing inverter, battery or panel line is a *fail* for that check: the quote
  as written cannot carry the house. A line that exists but has no quantity or rating is a *check*: FitCarry cannot tell,
  so the buyer must ask before paying. It never becomes a pass.
- **Unknown battery chemistry** is read as lead-acid (depth of discharge 0.5), the cautious reading.
- **Several inverter lines** are treated as paralleled units: power, surge and charge-controller limits add up.
- **Mixed battery voltages** in one bank fail the voltage check; same voltage but a different size or type is a warning.
- **The inverter fix** only suggests standard sizes larger than the quoted inverter, assuming the default 2× surge. A smaller
  size with a better surge rating would also pass, but suggesting a smaller inverter reads as a contradiction.
- **Questions never change the verdict.** Only fail, tight, warn and check do. A missing warranty or labour line is a question.
- **Payback by generator size** uses 30.4167 days a month (365 ÷ 12), stored with the other payback factors in
  `config/rules.json`. An installer question about running heavy loads one at a time appears when the buyer picks two or more
  (`checks.carry.askWhenHeavyLoadsAtLeast`).

## Consequences
- Golden cases `no-battery`, `no-panels`, `no-inverter`, `*-qty-null`, `battery-voltage-unknown` and `mixed-battery-*` lock
  these readings.
- A quote the AI misread shows up as *Check before you pay* with a question, not as a false *Don't pay yet*.

## Rollback
Each reading is one branch in `src/engine/checks/*.ts` with a golden case; change the branch and the case together.
