# Quote reader on the live site (13 December 2026)

Two reads of the same made-up quote on https://fitcarry.sasateguh.com, on an iPhone 13 screen size in WebKit: once as
pasted text and once as a photo (a picture of the quote drawn in the browser). The quote is made up and names no real
installer: a 5 kVA 48 V inverter (₦650,000), two 12 V 200 Ah tubular batteries (₦760,000), two 550 W panels
(₦240,000) and installation (₦150,000), total ₦1,800,000 in Lagos. It is the same system as sample A.

## What the reader returned

| Input | Lines read | Total read | Lines marked "Check this" | Answer after "Family house", Lagos |
|---|---|---|---|---|
| Pasted text | 4 of 4, every price and spec right | ₦1,800,000 | 0 | Don't pay yet |
| Photo | 4 of 4, every price and spec right | ₦1,800,000 | 0 | Don't pay yet |

The reader put the installation line under protection and fitting with medium confidence and, on the text read, noted
that it "bundles labour with cables and accessories; no breakdown given". No console errors; no sideways scroll.

## Cost (from the site's usage table)

| Read | Model | Input tokens | Output tokens | Stop reason | Cost |
|---|---|---|---|---|---|
| Text | claude-opus-5-5 | 3,245 | 1,120 | end_turn | $0.0354 |
| Photo | claude-opus-5-5 | 3,834 | 1,083 | end_turn | $0.0370 |

Two earlier reads with a schema that was rejected later (ADR 0025) cost $0.0208 and $0.0231 and are in the same table.
Four direct API calls made while finding the fault are not in the table; from their token counts they cost about $0.08.
All of it is inside the limits in `config/limits.json` ($3 a day, $40 in total), which were not changed.

## What was fixed on the way

- Every read failed with HTTP 400 until the schema had at most 16 union-typed fields (ADR 0025).
- The total the reader found reached the form but the "Quote total" box stayed empty; the box now shows it.
