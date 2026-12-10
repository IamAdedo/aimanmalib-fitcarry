# 0009. No free text for household load

- Status: accepted
- Date: 2026-12-10

## Context
The engine needs appliance wattage, count and hours. Mapping free text to appliances with AI is slower, costs money and can be wrong.

## Decision
Load is entered with appliance tiles, three household presets and an "Other appliance" row (name and watts). The appliance list and
presets live in `data/` and `config/presets.json`. AI is used where it wins: reading messy documents.

## Consequences
- Load entry is exact, free and fast on a phone.

## Rollback
A free-text helper could be added later as an optional shortcut that fills the same tiles.
