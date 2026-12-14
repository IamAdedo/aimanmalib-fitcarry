# The quote reader on five real quotes (14 December 2026)

[`real-quotes-2026-12-13.md`](real-quotes-2026-12-13.md) typed five public Nigerian home solar quotes into FitCarry
by hand. This report gives the same five posts to the quote reader on the live site,
https://fitcarry.sasateguh.com, and compares what it read with what was typed.

## How we did it

- Each post was pasted in as text, the way a buyer pastes a quote from WhatsApp, and sent to the site's reader
  (`POST /api/extract`, prompt version `extract-3`). The posts are text, so no photo of a real quote was read here;
  photos were tried on a made-up quote in [`reader-live-2026-12-13.md`](reader-live-2026-12-13.md).
- The pasted text is the post's quote only, with user names masked. For the lithium quote the original post is not on
  that page, so the copy another user quoted there was used. For the 24 V quote the price is in the installer's own
  reply, so the system description and that reply were pasted together.
- The pasted text is not kept in the repo. What the reader returned is kept in
  [`data/real-quotes/read/`](../../data/real-quotes/read/), with the text it quoted from each post removed.
- [`tests/real-quotes-reader.test.ts`](../../tests/real-quotes-reader.test.ts) checks that each reading has the same
  total and the same priced lines as the typed quote, runs the engine on the reader's lines as they come, and fails if
  the answer differs from the typed one or if any number in this report or the README stops matching.

## Results

| Quote | Lines read (typed) | Prices right | Total right | Unsure lines | Answer from the reader's lines | Cost |
| --- | --- | --- | --- | --- | --- | --- |
| 5 kVA, 4 tubular batteries | 4 (4) | 4 of 4 | Yes | 1 | Don't pay yet | $0.0296 |
| 7.5 kVA, 2 tubular batteries | 7 (6) | No prices per line in the post | Yes | 4 | Don't pay yet | $0.0487 |
| 5 kVA, 7.5 kWh lithium | 13 (13) | 13 of 13 | Yes | 8 | Check before you pay | $0.0733 |
| 5 kVA 24 V, 4 tubular batteries | 3 (3) | No prices per line in the post | Yes | 3 | Don't pay yet | $0.0296 |
| 5 kW 48 V, 1 lithium battery | 18 (18) | 18 of 18 | Yes | 2 | Don't pay yet | $0.1036 |

"Unsure lines" are lines the reader marked medium confidence. It marked no line low, so no line was held back as
"Check this" before the check could run. In all five the answer from the reader's lines is the answer from the typed
lines. Five reads cost $0.28 in total, from the site's usage table; every read stopped normally (`end_turn`). The
limits in `config/limits.json` were not changed.

## Quote by quote

### nairaland-5kva-tubular

Every line, price and the ₦3,120,000 total read right. The reader put "Accessories and Labour" under other parts
rather than labour, marked it unsure, and said why: accessories and labour combined in one line; individual accessories not itemised.
Answer: Don't pay yet, as typed. Cost $0.0296.

### nairaland-7-5kva-two-batteries

The post gives no price per line, only "3 m quotation plus installation", and the reader read that ₦3,000,000 as the
total. It read one line more than was typed: "After sales service", which the typed quote left out. What it said it
could not settle:

- No per-line prices given; only an overall figure of 3m
- Unclear whether the 3m includes installation or installation is charged extra
- Charge controller type (MPPT or PWM) not stated; 'SMS' may be a brand name
- Battery voltage not stated; '220amp' read as 220Ah
- Panel and inverter brand/model details and warranties not stated

The battery voltage stays empty, where the typed quote assumed 12 V. The answer is the same: Don't pay yet. Cost $0.0487.

### nairaland-5kva-lithium-7-5kwh

All 13 lines and the ₦2,431,000 total read right, including the cable written "6300×25=157,500" and the screws
written "300*10÷3000". What it noted:

- "÷" read as "=" in panel and screw lines
- "7.5khw" read as 7.5 kWh
- DC breaker side (PV or battery) not stated
- Trunking/changeover/accessories combined in one line

Eight of the 13 lines are marked unsure, more than in any other quote; the post is one run-on line with typos. The
battery is read as 7.5 kWh with no voltage, as typed, so the night-battery check stays unknown.
Answer: Check before you pay. Cost $0.0733.

### nairaland-5kva-24v-lekki

The post gives one price, "1.850M", for the whole system; the reader read it as ₦1,850,000 and the three parts without
prices. What it noted:

- Single package price for the whole installation; no per-item prices
- No separate lines for breakers, cables, mounting, labour or warranty

The battery voltage stays empty (the post says "220amp"), where the typed quote assumed 12 V. Answer: Don't pay yet.
Cost $0.0296.

### installer-page-5kw-lifepo4

The longest quote: 18 lines, every price and the ₦3,181,750 total read right. The panels appear on the page only as
a total for six (₦819,000), and the reader split it into 6 × ₦136,500 as the typed quote does. It read the inverter as
5 kW 48 V and the battery as 51.2 V 100 Ah lithium. What it noted:

- Subtotals (₦74,000 breaker kit, ₦2,183,750 Option A inverter total, ₦71,000 PV kit, ₦998,000 solar total) not listed as separate items
- 125A molded breaker side (AC or battery DC) not stated; assumed battery side
- Unit of PV cable x15 (metres or rolls) not stated

Answer: Don't pay yet. Cost $0.1036.

## What this does not show

- Five quotes are not a survey, and all five were text. A blurred photo or a handwritten quote will be harder.
- The reader reads; the buyer still confirms every line, and the rules engine decides the answer.
- The hours of use, city and grid are the same assumptions as in the typed report, so the answers carry the same
  caveats.
