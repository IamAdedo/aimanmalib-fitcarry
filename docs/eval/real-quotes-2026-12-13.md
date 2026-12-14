# Tried on five real quotes (13 December 2026)

The samples on the site are made up. To see what FitCarry says about quotes people really get, we took five home solar
quotes that were posted in public in Nigeria: three on Nairaland where buyers or installers shared a quote, one installer's
showcase post on Nairaland, and one installer's package page. Each one is typed into the same form a buyer uses, line by
line, as the post gives it. The files are in [`data/real-quotes/`](../../data/real-quotes/), and
[`tests/real-quotes.test.ts`](../../tests/real-quotes.test.ts) runs the engine on them and fails if any answer or number
below stops matching.

## How we did it

- Only the link to each post is kept. No names, phone numbers or pictures from the posts are in the repo.
- A post never says everything the checks need. Every input a post leaves out is listed under "Assumed" with what we used
  instead: the city (Lagos), the grid ("some grid"), and the hours of use, which are the site's default hours for each
  appliance tile. Change those and the numbers move, so read each answer together with its assumptions.
- The quotes were typed in by hand. On 14 December the quote reader read the same five posts; what it read is in
  [`reader-real-quotes-2026-12-14.md`](reader-real-quotes-2026-12-14.md).
- Running the checks cost nothing: the engine runs in the browser and makes no API call.

## Results

| Quote | Posted by | Answer |
| --- | --- | --- |
| 5 kVA, 4 tubular batteries, 9 × 400 W | Installer, Nairaland, April 2024 | Don't pay yet |
| 7.5 kVA, 2 tubular batteries, 8 × 250 W | Buyer, Nairaland, June 2024 | Don't pay yet |
| 5 kVA, 7.5 kWh lithium, 5 × 550 W | Buyer, Nairaland, July 2025 | Check before you pay |
| 5 kVA 24 V, 4 tubular batteries, 4 × 600 W | Installer, Nairaland, June 2023 | Don't pay yet |
| 5 kW 48 V, 1 lithium battery, 6 × 605 W | Installer's website, May 2025 | Don't pay yet |

All five have the same gap: too few panels for the rainy season. July is the dullest month in Lagos, and in every
quote the panels make less in a July day than the house uses. The battery is the second gap. None of the four quotes
with a stated battery size covers all 12 night hours; the closest, at 11.7 hours, is the 24 V quote with four tubular
batteries.

### nairaland-5kva-tubular

Source: <https://www.nairaland.com/8059336/lets-talk-solar-power-system> (an installer answering a buyer who listed his
appliances, April 2024).

Quote: 5 kVA hybrid inverter ₦600,000; 4 × 12 V 220 Ah tubular batteries at ₦305,000; 9 × 400 W panels at ₦120,000;
accessories and labour ₦220,000. Total ₦3,120,000.

Assumed: the post gives no city, hours, grid or fuel spend. Appliances as the buyer listed them: a 1.5 hp AC, a TV, two
freezers, a pump, 10 LED bulbs, an iron, three standing fans, a washing machine and a blender.

Answer: Don't pay yet.

- Night battery: 4.8 kWh usable, about 6.8 of 12 night hours.
- In July the panels make 10.3 kWh a day against 19.9 kWh needed.
- Safety parts not listed: solar DC breaker, surge protector (SPD), earthing. They may sit inside "accessories", which is the
  question to ask.
- The inverter's voltage is not stated, so the voltage match stays a question.

### nairaland-7-5kva-two-batteries

Source: <https://www.nairaland.com/8003736/guys-using-solar-energy-instead/20> (a buyer asking whether a ₦3,000,000
quote is too much, June 2024).

Quote: 7.5 kVA inverter, 2 × 220 Ah tubular batteries, 8 × 250 W panels, a 60 A charge controller and a surge
protector, with installation. Only the total is given.

Assumed: Lagos, 12 V batteries, default hours. The buyer's list: a 65-inch TV (entered as the 55-inch tile), Starlink
(entered as a router, which undercounts it), a DVD player, two fans, a washing machine, an inverter fridge and three
bulbs.

Answer: Don't pay yet.

- Night battery: 2.4 kWh usable, about 8.3 of 12 night hours. The buyer asked for 20 to 24 hours of power.
- In July the panels make 5.7 kWh a day against 8.2 kWh needed.
- 2 kWp of panels on a 7.5 kVA inverter: the inverter is far bigger than anything the panels and two batteries can feed.
- Safety parts not listed: solar DC breaker, earthing.

Replies in the thread said much the same: too few batteries and panels for that inverter.

### nairaland-5kva-lithium-7-5kwh

Source: <https://www.nairaland.com/390522/solar-energy-complement-fta/2102> (a buyer posting an installer's itemised quote,
July 2025).

Quote: 5 × 550 W panels at ₦105,000; a 7.5 kWh lithium battery ₦1,250,000; 5 kVA hybrid inverter ₦395,000; 25 m of
10 mm cable, DC and AC breakers, DC and AC surge protectors, a voltage regulator, racks, screws and small accessories.
Total ₦2,431,000. The lines add up to ₦2,431,500.

Assumed: Lagos, the site's "family house" list of appliances, default hours.

Answer: Check before you pay.

- Night battery: battery size unknown. The quote gives 7.5 kWh but no voltage or Ah, and the form asks for those, so
  the night check becomes a question for the installer rather than a number.
- In July the panels make 7.9 kWh a day against 9.7 kWh needed.
- Safety parts not listed: earthing. There is no labour line either.

This is the one answer that is not "Don't pay yet", and it is because a number is missing, not because the quote is
sound. It also shows a gap in the form: a battery sold by kWh cannot be entered as kWh.

### nairaland-5kva-24v-lekki

Source: <https://www.nairaland.com/7729763/installation-5kva-24v-hybrid-inverter> (an installer showing a finished
job in Lekki, June 2023).

Quote: 5 kVA 24 V hybrid inverter, 4 × 220 Ah tubular batteries, 4 × 600 W panels. ₦1,850,000. The installer says it
"carries a 1 hp inverter AC and other gadgets".

Assumed: 12 V batteries; a 1 hp inverter AC plus the site's "small flat" list; default hours.

Answer: Don't pay yet.

- Night battery: 4.8 kWh usable, about 11.7 of 12 night hours.
- In July the panels make 6.9 kWh a day against 10.3 kWh needed.
- Safety parts not listed: solar DC breaker, surge protector (SPD), earthing.

### installer-page-5kw-lifepo4

Source: <https://www.thrillhouse.com.ng/thrill-active-mini-5kw-solar-inverter-package/> (an installer's package page,
May 2025, option A).

Quote: 5 kW 48 V hybrid inverter ₦550,000 with a two-year warranty; 1 × 51.2 V 100 Ah LiFePO4 battery ₦1,465,000 with a
ten-year warranty; 6 × 605 W panels ₦819,000; every breaker, surge protector, cable, rack and both installation lines
priced one by one. Total ₦3,181,750.

Assumed: Lagos; the page's own list of what the package can power, with the AC and freezer in the daytime only, as the
page says.

Answer: Don't pay yet.

- Night battery: 4.1 kWh usable, about 10.0 of 12 night hours.
- In July the panels make 10.4 kWh a day against 15.6 kWh needed.
- Safety parts not listed: earthing.

This is the most complete quote of the five, with every part priced. It still falls short because the list of what it
can power is longer than one battery and six panels can carry through a rainy July.

## What this does not show

- Five quotes are not a survey. They are the ones we could find with enough detail to type in.
- The answers depend on the assumptions above. A buyer who enters their own hours and city may get a different answer.
- This report covers the typed quotes only; the reader's results are in
  [`reader-real-quotes-2026-12-14.md`](reader-real-quotes-2026-12-14.md).
