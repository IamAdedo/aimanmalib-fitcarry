# 0052. One household survey in "Why it matters", quoted for what it says

Status: accepted (2026-12-17)

## Context

"Why it matters" and the README's problem section gave national figures (people without power, petrol, generator
fuel, sunshine) but nothing from families who already bought solar. A peer-reviewed survey from Maiduguri (Maina and
Inuwa, 2023, n = 109) asked exactly that. Its sample is small, from one city, and was found through installers'
referrals, so it cannot stand for Nigeria, and "complained of the inefficiency of the already installed capacity" is
not the same as "was cheated".

## Decision

- The study lives in `data/household-study.json`: title, authors, journal, month published, place, fieldwork months,
  sample, sampling method, the two abstract figures, DOI, date read and the abstract sentences as read.
- The landing page shows it as one more ledger row after the electricity-access row, with no new styles. The value is
  the capacity complaint share; the sentence names the sample, the place, the fieldwork months, the "any problem" share
  and that the homes came through installers' referrals, so the figures speak for those homes and not for Nigeria. The
  source line links the DOI. English and Malay carry the text; the beta languages fall back to English like the rest of
  the ledger.
- Both READMEs quote the same figures in their problem sections and list the survey under data and sources.
- `tests/household-study.test.ts` builds the expected page row and README text from the data file, so the page and the
  READMEs cannot drift from it.

## Undo

Remove the `study` row from `WhyItMatters` (and its keys) and the README sentences; or replace the data file with a
different study, which moves page and README tests with it.
