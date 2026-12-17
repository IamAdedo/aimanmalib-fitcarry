# 0064. On a laptop the hero title starts level with the sun

Status: accepted (2026-12-18)

Builds on ADR 0053 (the compact header and a hero phone that fits a laptop's first screen).

## Context

On a laptop the hero's left column was centred against the phone: an empty grid row above the title and one below the
buttons. With the phone on its sun taller than the words, the title started 109 px under the header at 1280 and
1440 px wide, so the first screen opened on empty night before the question. The right-hand column already holds the
phone with a real screenshot of the live result (ADR 0053), so it was not empty.

## Decision

- The centring rows go (`src/app/landing.css`, the `min-width: 60rem` hero grid). The title starts on the same line
  as the top of the sun (32 px under the header), and the longer lead follows the buttons in the same column, beside
  the lower half of the phone, instead of running on under both columns. The first screen ends on the lead and the
  page is 154 px shorter at 1280 and 1440 px.
- The limits live in `config/landing.json` `desktopHero`: the title starts at most `titleGap` (96) CSS pixels under
  the header, and the phone takes at least `phoneShare` (half) of the right-hand column's width.
- Phones and tablets are unchanged: their hero has no centring rows.

## Checks

`e2e/masthead.spec.ts` "on a laptop the title sits close under the header …" measures 1440 × 900 and 1280 × 800, light
and dark: the gap, the phone's column in the right half, the phone's share of it and its picture shown. It was red on
the live site before the change (109 px).

## Rollback

Restore the previous grid (`grid-template-rows: 1fr auto auto auto auto 1fr auto` with areas `". stage" "title stage"
"subtitle stage" "audience stage" "actions stage" ". stage" "more ."`) and raise `titleGap`.
