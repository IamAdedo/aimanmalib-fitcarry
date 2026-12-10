# 0001. The AI reads; the engine decides

- Status: accepted
- Date: 2026-12-10

## Context
FitCarry tells a buyer whether a solar quote will carry their home. A wrong number here costs real money, and language models
can produce plausible numbers that are not grounded in anything.

## Decision
The model does exactly two jobs: (a) turn a quote document into structured JSON, and (b) answer "what if" questions by calling
engine functions as tools. Every number in a verdict comes from a deterministic TypeScript engine (`src/engine/`) that reads its
thresholds from `config/rules.json` and its sunshine data from `data/`.

## Consequences
- The engine is testable with golden cases and hand calculations.
- The model cannot invent a verdict number; the results page can show the formula and source behind each check.
- Extraction mistakes are caught by the buyer on the confirm table before the engine runs.

## Rollback
None. This is the core of the product.
