# Data and sources

Every number the engine uses lives in a file, not in code. Each data row records the page it was read from (`source`), the
date it was read (`retrieved`) and, where a figure was read off a table, the exact text (`readAs`). Refreshing a value means
editing the file and its date; the engine and tests pick it up without code changes.

| File | What it holds | Source |
|---|---|---|
| `data/cities.json` | 36 state capitals and Abuja, with coordinates | Wikidata, coordinate property P625, one item link per city |
| `data/irradiance/<city>.json` | Monthly and annual all-sky solar irradiance (kWh/m²/day) | NASA Prediction Of Worldwide Energy Resources, Climatology API, `ALLSKY_SFC_SW_DWN`, community `RE` |
| `data/appliances.json` | Running watts, duty, starting surge and default hours per appliance tile | Generator makers' wattage charts (Honda, Champion, Generac), a Virginia Tech extension guide, appliance spec sheets |
| `data/generators.json` | Petrol generator litres per hour at half load | Manufacturer spec pages (Champion, Sumec Firman): tank size ÷ run time at 50% load |
| `data/fuel.json` | Default petrol price | National Bureau of Statistics, Premium Motor Spirit Price Watch |
| `config/rules.json` | Every engine threshold and factor | Product specification, section 5.2 |
| `config/presets.json` | The three house presets | Product specification, section 5.2 sample loads |

## Solar irradiance

`npm run data:irradiance` fetches one city per second from the NASA climatology API and rewrites `data/irradiance/`. Pass a city id
(`npm run data:irradiance -- lagos`) to refresh one file. The app never calls NASA at runtime.

The NASA climatology is served on a one-degree grid, so neighbouring capitals in the same cell share values (for example Abeokuta
and Ibadan, or Owerri, Umuahia and Uyo). That is the resolution of the source, not a copy error.

Lagos is listed instead of Ikeja, the state capital: Ikeja sits inside the Lagos metropolis and buyers name the city.

The project asks users to include this reference (copied from its referencing guide,
https://power.larc.nasa.gov/docs/referencing/):

```text
The data was obtained from National Aeronautics and Space Administration (NASA) Langley Research Center's Prediction Of
Worldwide Energy Resources (POWER) project funded through the NASA Earth Science Division.
The data was obtained from the POWER Project's Climatology API v2.10.2 on 2026/12/12.
```

## Appliances

Running watts are the figure a generator maker or appliance maker prints for that kind of appliance. Starting surge is
starting watts ÷ running watts from the same chart. Where a source gives a range, `readAs` quotes the range and the chosen
value sits at the low end for running watts (the buyer can edit it).

Duty is the share of switched-on time an appliance actually draws its running watts. For fridges the Virginia Tech guide says
to count about a third of plugged-in hours; FitCarry uses 0.4 for a hot kitchen. Duty for freezers, water dispensers and air
conditioners is FitCarry's working figure, flagged in `dutyNote` and shown to the buyer as an assumption.

## Generators and fuel

Fuel use at half load is tank litres ÷ hours at 50% load from each model's spec page. FitCarry stores the median litres per
hour per kVA across the models and multiplies by the generator size the buyer picks. Buyers who know their weekly fuel spend
type that instead, which is the more accurate input.

## Price bands

`data/harga/<category>.json` (harga = price) holds dated listings from Nigerian solar shops' own product pages, read by
hand once on 2026-12-13 with robots.txt respected (ADR 0026): three 550 W panels, three 5 kWh LiFePO4 batteries and three
5 kVA hybrid inverters, each with its URL, date and the line as read. The price check compares a quote with the range
these give (cheapest to dearest, widened by `config/rules.json` → `priceCheck.bandMargin` each way) only when a category
has at least `priceCheck.minSourcesPerCategory` distinct pages. Listings found: panels 3, batteries 3, inverters 3
(retrieved 2026-12-13).

## Household survey

`data/household-study.json` holds one published survey quoted under "Why it matters" and in the README's problem section
(ADR 0052): Maina and Inuwa, *Factors Affecting Solar Energy Satisfaction among Households in Maiduguri, Borno State,
Nigeria*, Journal of Agricultural Economics, Environment and Social Sciences 9(1): 41–51, April 2023
(https://doi.org/10.56160/jaeess2023/vol9iss1/003). Only figures stated in the abstract are kept: 109 households, about
85% had met some problem, 53.7% complained that the capacity already installed was inefficient. The methods say the data
were collected in June and July 2022 and the homes were found through solar installers' referrals (snowball sampling), so
the figures speak for those homes in one city, not for Nigeria, and the page says so. Read on 2026-12-17; that day the
journal's own site showed a hosting suspension page, so the abstract was read from the DOI record's indexed copy.
