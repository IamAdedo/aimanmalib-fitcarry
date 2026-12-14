# Pidgin second reading, 2026-12-14

`npx tsx --env-file=.env eval/pidgin/review.ts` at 2026-12-14 04:28 UTC. The model
(claude-opus-5-5, served by claude-opus-5-5, effort high) read 100 Pidgin strings from
`messages/pcm.json` beside their English source with the reviewer instructions in `prompts/pidgin-review.md`. It did
not write these strings. Stop reason end_turn; cost $0.0878 (token use × config/model.json prices).

## How the strings read

The translation is generally accurate and readable, follows BBC Pidgin spelling (di, dis, wetin, happun, tins) and keeps every placeholder intact, and the tone toward installers stays neutral. The main issues are a few literal English structures in the longer questions and two labels (card.surge, fix.title) that shift meaning slightly. None of the verdicts or numbers are reversed.

## Strings it flagged (7)

| Key | Problem | Now | Suggested | Why |
| --- | --- | --- | --- | --- |
| `questions.carry.low_margin` | unnatural | Your appliances fit draw {peakWatts} W at once and di inverter na {inverterWatts} W. Wetin go happun if everything on together? | Your appliances fit draw {peakWatts} W at once and di inverter na {inverterWatts} W. Wetin go happun if everything dey on together? | "if everything on together" is missing the verb "dey" and reads as broken English rather than Pidgin. |
| `questions.surge.too_high` | unnatural | To start di biggest motor fit pull {surgeWatts} W, pass di inverter {capacityWatts} W surge rating. Di inverter go trip when di pump or fridge start? | When di biggest motor start, e fit pull {surgeWatts} W, pass di inverter {capacityWatts} W surge rating. Di inverter go trip when di pump or fridge start? | "To start di biggest motor fit pull" copies the English gerund structure and is awkward in Pidgin. |
| `card.surge` | meaning | Motor start | Surge for motor start | "Motor start" drops the idea of a surge, so the card no longer says it checks the power spike when a motor starts. |
| `fix.title` | meaning | Make dis quote work | Wetin go make dis quote work | Without "to" the heading reads as an order to the buyer instead of introducing the list of fixes. |
| `questions.panelsWorstMonth.short_grid` | meaning | For di month wey sun no plenty, di panels dey make about {pvKwh} kWh a day against {needKwh} kWh. Di grid go charge di batteries when sun no reach? | For di month wey sun no plenty, di panels dey make about {pvKwh} kWh a day, but di house need {needKwh} kWh. Di grid go charge di batteries when sun no reach? | Dropping "needed" leaves {needKwh} unexplained, so the reader cannot tell it is what the house needs. |
| `landing.hero.phoneCaption` | unnatural | Sample A wey we make up, checked for di live site. | Sample A wey we make up, we check am for di live site. | The English participle "checked" makes the caption read as English with Pidgin words mixed in. |
| `check.result.lead` | unnatural | We check am against {loads} appliances for {city}, {nightHours} hours of night. | We check am against {loads} appliances for {city}, {nightHours} hours for night. | "hours of night" is a literal English carry-over; Pidgin says "hours for night". |

No finding was dropped.
## Applied

All seven flagged strings were changed in `messages/pcm.json` to the suggested text. An earlier run the same day, under a
rule that dropped findings quoting only one sentence of a string ($0.1089), flagged three more that this run did not
repeat; they were judged right and applied too:

- `questions.carry.one_heavy_at_a_time` (meaning): "count your heavy appliances one by one" read as listing them, not as
  the assumption that they run one at a time. Now: "FitCarry take am say your heavy appliances ({loads}) go run one at a
  time. Na so dem suppose run for dis system?"
- `questions.surge.near_limit` (unnatural): first sentence now "When motor dey start, e fit reach {surgeWatts} W against
  {capacityWatts} W surge rating."
- `fix.none` (unnatural): "Notin to add: di inverter, batteries and panels don cover your list."

Both runs together cost $0.1967 of build use. The strings still carry "(beta)" on the language switch until a native
speaker reads them (ADR 0023).
