# 0013. Our own SVG chart

- Status: accepted
- Date: 2026-12-10

## Context
The results page shows 12 months of solar production against the household need. Chart libraries add weight to a phone page.

## Decision
A hand-written SVG chart: 12 bars, a need line, the worst month marked. An equivalent data table is provided for screen readers.
No chart library.

## Consequences
- Small page weight; full control over accessibility and print.

## Rollback
Swap the component for a library chart if requirements outgrow it.
