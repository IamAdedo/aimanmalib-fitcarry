# FitCarry design

The visual rules for every FitCarry screen. Tokens come from ADR 0012 and live in `config/brand.json`; this file says how they
are used. Change a value in config, not in a component.

## Scene

A buyer in Nigeria holds an installer's quote and a phone, often outdoors, often on a slow connection. They are not an
engineer. The screen must answer one question in a glance: can I pay this quote?

## World

- **Night and sun.** The brand frame is the night sky (`night`) with the rising sun (`sun`): the mark, the home page horizon.
- **The paper sheet.** The checker itself sits on a sheet of paper (`paper`) laid under the night bar, like the quote on a
  table. Forms and results are on paper because they are read outdoors and printed; dark text on paper keeps contrast high
  in sunlight.
- **The verdict band** is the one loud moment: a full-width band in the verdict's own colour with the verdict as large display
  type and its main reason in one sentence. Nothing else on the results page competes with it.

- **The landing page** (ADR 0019) starts on night with the sun setting behind a phone that holds a real screenshot of a
  result, then lays the story on the paper sheet: first the five public quotes from Nigeria, each a slip with its
  answer stamped across the head and a tally of the answers above them (ADR 0050), then the problem ("Why it matters",
  sourced figures), then the product
  ("How it works": three steps, each on its own phone, with the made-up quote laid over the first one like paper held up
  to the screen, ADR 0047), then what comes out ("What you
  get": three large pieces of one result, each with numbered index tabs on its edge and a note per tab, ADR 0048), then
  closes on night with the sun on the horizon and the name set as wide as the page, cut by the page's edge (ADR 0055).
  Each part of the sheet opens on a perforated tear line with the day's arc above it, the sun a little further along in
  each part (`config/landing.json` `sunpath`). Device frames only ever hold real
  screenshots of the live site, and stay brand night in both schemes.

- **The reading pages** (`/how-it-works`, `/about`, ADR 0042) put the title on night and the text on the sheet. On
  `/how-it-works` the sky is the data: one sun per city at its real place, sized by its dullest month. The sums of the
  worked example are the display type; nothing around them is boxed.

## Colour

| Token | Use |
|---|---|
| `night` | brand bar, ink on paper, selected presets and options, the chart's need line |
| `sun` | the one primary button per screen, current step, chart bars, focus rings, link underlines |
| `paper` | the sheet; text on the verdict band |
| `pass` / `warn` / `fail` | status only: verdict band, check badges, card borders |

Tints are mixed from these tokens with `color-mix()`; components never carry colour literals. Status is always colour +
icon + word together, never colour alone.

**Dark scheme** (ADR 0033): when the device asks for dark, the paper sheets swap to the `dark` set in `config/brand.json`
(a charcoal sheet, warm light ink, lighter status tones); the night bar, the hero, the sun and the Ask panel stay as they
are. Text on a sun fill is always the brand night (`--on-sun`).

## Type

- Display: Bricolage Grotesque (headings, the verdict, step counts). Body: Atkinson Hyperlegible (everything else).
  Digits everywhere come from the display face: the body face slashes its zero, which read as "4,Ø00 W" in prices and
  watts (ADR 0033). Both self-hosted.
- Scale: verdict up to 5.5 rem, step titles up to 3.25 rem, block titles up to 2.2 rem, card titles 1.25 rem, body 1 rem,
  small 0.875 rem. Numbers use tabular figures.
- Landing text is 16 to 17 px, captions and sources included, and no line runs past 75 characters (`--read`, 31em;
  measured in `e2e/home.spec.ts`).
- No uppercase eyebrow labels above headings.

## Layout

- Spacing unit 8 px. Phone first at 375 px and down to 320 px with no sideways scroll.
- Form steps are one column, at most 46 rem wide. Results answer first (ADR 0056): the verdict and its reason, then from
  60 rem two columns, fix and installer questions on the left, the checks that need a look (worst first) on the right;
  on phones the same order in one column. The checks with nothing to fix and the year chart are folded rows below.
- Cards are flat: one border, no shadow, never a card inside a card.
- Touch targets at least 44 px; inputs 48 px. Locked by `e2e/touch.spec.ts` (every control on `/`, `/check` steps 1–2 and the result, with every details panel open).
- On phones (below 40rem) the forward button of steps 1 and 2 sticks to the bottom of the screen on a paper strip with a hairline above it (`StepActions`); a focused field is scrolled clear of it in script, because WebKit ignores `scroll-margin`.

## Components

- **Step rail:** three numbered steps (a real sequence), the current one marked in `sun`; finished steps are buttons back.
- **Buttons:** one filled `sun` primary per screen; secondary buttons outlined in ink. Labels are verbs.
- **Appliance picker:** grouped rows (group icon + name), each row name, watts and a − count + stepper; a chosen row is
  tinted with `sun`.
- **Quote reader** (step 1, ADR 0020): one flat panel tinted with `sun`, three outlined ways in (photo, upload, paste);
  its messages sit inside the panel with no box of their own. A read line it was unsure about has a full `warn` border,
  "Check this" with the warning icon, the words from the quote and a "This line is right" button.
- **Check card:** title, status badge (icon + word), one sentence with the numbers, notes from related checks, and a
  "How we checked" disclosure with the formula and its sources.
- **Comparison** (ADR 0043): each quote is a slip with its verdict as a coloured head; the checks below are hairline rows
  with one line per quote. Bars are drawn in units of the home's need, so the need line stands at one place on every bar
  down the page. `sun` fills, `fail` when the check fails, and the status badge repeats it in words.
- **Folded row** (ADR 0056): a native `details` between hairlines, the title in the display face with what is inside
  named under it, and a 44 px round chevron outlined in ink that turns when open. Printing opens it.
- **Home page folds and rails** (ADR 0061): the three reference parts at the foot of the home page fold behind their own
  heading with a plus that turns into a cross; on phones the long parts slide sideways in scroll-snap rails with the next
  one showing at the edge. The five real quotes never fold.
- **Year chart:** hand-drawn SVG (ADR 0013): twelve bars, a dashed need line, the dullest month outlined and named in the
  legend, with the same numbers in a table.
- **Icons:** one drawn set in `src/components/Icon.tsx`, 24 px grid, 1.75 stroke. No emoji as icons.

## Motion

Only `transform` and `opacity`: the verdict band rises in once, buttons press. `prefers-reduced-motion` turns both off.
No blur or backdrop filters anywhere (they crash WebKit when animated).

## Do not

- Purple or indigo gradients, glass panels, uniform grids of icon cards, numbered decoration that is not a sequence.
- Words that accuse the installer (scam, cheat, fraud); FitCarry checks numbers.
- Faint text: body text at least 4.5:1 on its background.
