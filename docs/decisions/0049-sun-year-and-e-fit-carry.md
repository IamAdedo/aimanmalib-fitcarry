# 0049. "Why it matters" draws the year of sun; "E fit carry?" answers in Pidgin

Status: accepted (2026-12-17)

Builds on ADR 0047 and ADR 0048 (landing page pictures) and ADR 0023 (Pidgin beta).

## Context

"Why it matters" said "24% less sun in Lagos in July than in April" as a figure only. The product's name is a Pidgin
question, yet on the English and Malay pages the only Pidgin was one link in the footer, and the Pidgin recording of
sample A played only on the Pidgin result page.

## Decision

- The sunshine row of "Why it matters" carries a small hand-written SVG chart: twelve bars of the configured city's
  NASA POWER monthly values (`facts.season.monthly`, the same numbers the check uses), bars from zero, the dullest month
  outlined like the result page's worst month, it and the brightest month labelled with their value. The values are also
  in the chart's accessible name. Nothing moves; the hero keeps the page's one moving moment.
- A new section, "E fit carry?", sits after the samples on every language's page: sample A's verdict band worked out by
  the engine in Pidgin (`src/landing/pidgin.ts`), and its Pidgin recording with a Listen button labelled in the
  visitor's language. `config/landing.json` `pidgin` picks the language and the sample. The heading is the same Pidgin
  question in every language; the text around it is in English, Malay and Pidgin and says Pidgin is still in beta.
- On the Pidgin page that recording is the samples' own clip, so the samples block does not show it a second time.

## Way back

Revert this commit. No data, engine or recording changes; the `pidgin` block in `config/landing.json` goes with it.
