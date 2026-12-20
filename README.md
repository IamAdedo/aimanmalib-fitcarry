<p align="center"><img src="brand/mark.svg" width="96" height="96" alt="FitCarry"></p>

<h1 align="center">FitCarry</h1>

<p align="center"><img src="https://img.shields.io/badge/Zura%20Hack-Beta%20Edition-F6B51E" alt="Zura Hack: Beta Edition"> <img src="https://img.shields.io/badge/track-AI%20and%20agents-0E1A2B" alt="Track: AI and agents"> <img src="https://img.shields.io/badge/licence-all%20rights%20reserved-0E1A2B" alt="Licence: all rights reserved"> <a href="https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml"><img src="https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI: lint, types and unit tests"></a></p>

<p align="center"><b>Check a home solar quote against your house before you pay.</b> · <i>Semak sebut harga solar rumah sebelum anda bayar.</i><br>
<a href="https://fitcarry.sasateguh.com">Live site</a> · <a href="https://fitcarry.sasateguh.com/check?sample=a">Demo: a made-up quote</a> · <a href="README.ms.md">Bahasa Melayu</a><br>
<a href="https://youtu.be/Etp1BokuvnE">▶︎ Demo video (1 min 43 s)</a> · <a href="https://x.com/aimanmalib_/status/2133898638137106882">X post</a><br>
Built in Malaysia by <a href="https://aimanmalib.com">Aiman Malib</a> · <a href="https://sasateguh.com">Sasa Teguh</a></p>

FitCarry runs 11 checks on a quote, using monthly sunshine for 37 Nigerian cities, and gives one of three answers.

<p align="center"><img src="docs/media/result-desktop.png" width="640" alt="FitCarry result for a made-up quote in Lagos on a desktop browser: Don't pay yet, with the night battery at about 5.1 of 12 hours"> <img src="docs/media/result-phone.png" width="200" alt="The same result on an iPhone 13"></p>

Built for **Zura Hack: Beta Edition**, track AI and agents. Built solo by Aiman during Zura Hack (7 to 20 Dec 2026). The repo was created on 9 Dec. Both pictures are the live site, opened on made-up sample A.

## Judges in 2 minutes

1. Open [fitcarry.sasateguh.com](https://fitcarry.sasateguh.com) on a phone or a laptop. No account, no key.
2. Tap "Check my quote", then "No quote to hand? Try ours". The quote reader reads a photo of a made-up quote of ₦1,800,000 and fills in 4 lines, each with the words it read. If it is unsure of a line, it marks that line "Check this" and waits for "This line is right". When the reader is resting, the lines come from its saved reading of the same made-up quote and the page says so.
3. Tap "Continue to your home", pick "Family house" and Lagos, then "Check this quote". The answer is **Don't pay yet**. The two 12 V batteries hold 2.2 kWh, about 5.1 of 12 night hours, and cannot make the 48 V the inverter needs. In July, the dullest month, the panels make 3.2 kWh a day against 10.7 kWh needed.
4. Tap "How we checked" or "Show the numbers" under any check to see the formula, the inputs and the source of each figure. Below the checks is the fix: 8 of the same batteries or 2 lithium 51.2 V 100 Ah batteries, and 7 panels, with what each adds to the price, then the questions to send the installer on WhatsApp.
5. Under "Ask FitCarry", tap "What if I add a 1 HP AC?". It runs the checks again with that change and answers from those numbers.
6. Tap "Make a share link" for a link that keeps the result for 30 days.
7. Back on the home page, tap "Compare two made-up quotes for one house". The ₦1,800,000 quote looks ₦2,640,000 cheaper than the ₦4,440,000 one, but with enough of its own batteries and panels for this house it comes to about ₦4,680,000.

## Screenshots

Four steps on an iPhone 13, taken from the live site by clicking through it, the way a judge would ([`scripts/readme-flow-shots.ts`](scripts/readme-flow-shots.ts)). From left: the landing page; a line the quote reader filled in, with the words it read on the quote; the answer for made-up sample A; Ask FitCarry on adding a 1 HP AC.

<p align="center"><img src="docs/media/flow-home.png" width="180" alt="FitCarry landing page on an iPhone 13: Will your solar quote carry your home? Check before you pay."> <img src="docs/media/flow-confirm.png" width="180" alt="The inverter line the quote reader filled in from the made-up quote, showing the words it read: 5kVA 48V hybrid inverter"> <img src="docs/media/flow-result.png" width="180" alt="Result for made-up sample A in Lagos: Don't pay yet, the night battery covers about 5.1 of 12 hours"> <img src="docs/media/flow-ask.png" width="180" alt="Ask FitCarry answering What if I add a 1 HP AC? from the rerun checks"></p>

## The problem

A solar quote in Nigeria is a list of parts and one big number. The family paying for it can't tell whether the battery will last the night or whether the panels can refill it in the rainy season. They find out after paying, when the inverter beeps at midnight and the generator comes back on. In a 2023 survey of 109 households using solar in Maiduguri, found through installers' referrals in June–July 2022, 53.7% complained that the capacity already installed was inefficient and about 85% had met some problem with their system ([Maina and Inuwa, 2023](https://doi.org/10.56160/jaeess2023/vol9iss1/003)); it speaks for those homes, not for all of Nigeria. Petrol averaged ₦1,532.93 a litre in April 2026 ([NBS](https://microdata.nigerianstat.gov.ng/index.php/catalog/157/)), so a system that falls short costs the family twice: once for the solar and again for the fuel.

## How it works

You give FitCarry the quote (a photo, a PDF, pasted text, or typed line by line), say what the house runs (start from a small flat, a family house or a home office and change the counts) and pick your state. A fixed rules engine in TypeScript then checks:

- **Carry and starting surge**: can the inverter run the busiest hour and start the pump or the freezer?
- **Night battery**: how many night hours the usable battery energy covers, by battery type.
- **Panels in the dullest month**: what the panels make in the worst month of the year for your city, against what the house needs.
- **Voltage match**: whether the batteries can be wired to the voltage the inverter needs.
- **Safety parts, warranty, charge controller and payback** against what you spend on fuel today.

The worst status sets the answer: *Looks right*, *Check before you pay* or *Don't pay yet*. The same quote always gets the same answer, in the browser and on the server. Every threshold sits in [`config/rules.json`](config/rules.json), and [`docs/ENGINE.md`](docs/ENGINE.md) shows each formula with a worked example.

Got two or three quotes? Add them under the first result and FitCarry compares them for the same home: one line per quote on every check, and what each would cost once it is big enough, at its own prices. The answer decides which does best, never the price alone ([ADR 0043](docs/decisions/0043-compare-quotes.md)).

## Tried on real quotes

The three samples are made up, so we also typed in five home solar quotes that people posted in public in Nigeria. Each one is entered line by line as the post gives it; anything the post leaves out (city, hours of use, grid) is filled with the site's defaults and listed in [`docs/eval/real-quotes-2026-12-13.md`](docs/eval/real-quotes-2026-12-13.md). Only the links are kept, with no names, numbers or pictures from the posts. [`tests/real-quotes.test.ts`](tests/real-quotes.test.ts) reruns the engine on all five.

| Source | System | Answer | Main reason | Quote reader | What the reader missed |
| --- | --- | --- | --- | --- | --- |
| [Nairaland, installer, 2024](https://www.nairaland.com/8059336/lets-talk-solar-power-system) | 5 kVA, 4 tubular batteries, 9 × 400 W, ₦3,120,000 | Don't pay yet | Battery covers about 6.8 of 12 night hours | 4 lines, 4 of 4 prices right | Nothing; 1 of 4 lines marked unsure (accessories and labour are one line) |
| [Nairaland, buyer, 2024](https://www.nairaland.com/8003736/guys-using-solar-energy-instead/20) | 7.5 kVA, 2 tubular batteries, 8 × 250 W, ₦3,000,000 | Don't pay yet | 2 kWp of panels on a 7.5 kVA inverter | 7 lines, no prices per line in the post | Nothing; battery voltage left empty, as the post gives none; 4 of 7 lines marked unsure |
| [Nairaland, buyer, 2025](https://www.nairaland.com/390522/solar-energy-complement-fta/2102) | 5 kVA, 7.5 kWh lithium, 5 × 550 W, ₦2,431,000 | Check before you pay | Battery voltage not stated; no earthing or labour line | 13 lines, 13 of 13 prices right | Nothing; 8 of 13 lines marked unsure |
| [Nairaland, installer, 2023](https://www.nairaland.com/7729763/installation-5kva-24v-hybrid-inverter) | 5 kVA 24 V, 4 tubular batteries, 4 × 600 W, ₦1,850,000 | Don't pay yet | July panels make 6.9 kWh a day against 10.3 kWh needed | 3 lines, no prices per line in the post | Nothing; battery voltage left empty, as the post gives none; 3 of 3 lines marked unsure |
| [Installer's website, 2025](https://www.thrillhouse.com.ng/thrill-active-mini-5kw-solar-inverter-package/) | 5 kW 48 V, 1 lithium battery, 6 × 605 W, ₦3,181,750 | Don't pay yet | July panels make 10.4 kWh a day against 15.6 kWh needed | 18 lines, 18 of 18 prices right | Nothing; 2 of 18 lines marked unsure |

In all five, the panels make less in a July day than the house uses. The quote reader on the live site then read all five posts, pasted in as text: it found every price and every total the posts give, and its lines give the same five answers. The last column compares its reading with the typed quote: unsure lines are the ones it asks the buyer to confirm, and where a post gives no battery voltage it leaves that box empty instead of guessing 12 V as we did. What it read and what it was unsure of is in [`docs/eval/reader-real-quotes-2026-12-14.md`](docs/eval/reader-real-quotes-2026-12-14.md).

The same installer sells a bigger package on another page: the same inverter with a 10.24 kWh battery and 9 × 605 W panels, ₦5,284,550 as stated (the page's own subtotals add up to ₦5,284,250). Checked for the same home, it is Check before you pay: the battery lasts the night and July panels just cover the day (15.60 kWh a day against 15.55 kWh needed), but the page does not state the charge controller's maximum solar input and does not list an earthing line, so those two stay open as questions. [Compare the two side by side](https://fitcarry.sasateguh.com/check?compare=thrillhouse-5kw). The pair is kept apart from the five quotes above.

## Honest limits

- FitCarry does not replace an installer's site visit. It checks the quote you have; it does not design a system.
- The quote reader (photo, PDF or pasted text) has a daily cap. When it is resting you type the lines in and every check still works. It reads the quote; the rules engine decides the answer, and you confirm every line it read before anything is judged.
- The price check appears only where there are enough dated public prices to compare with. Without them it is hidden, not guessed.
- Sunshine is a long-term monthly average on a one-degree grid, so a shaded roof or a bad year can do worse.
- Appliance watts are typical figures from published charts. Your own fridge or pump may draw more.
- The site is in English and Bahasa Melayu. Pidgin (beta) covers the whole result, and Ask answers in Pidgin. Hausa, Yoruba and Igbo (beta) cover only the verdict, the questions for the installer and the main buttons; the rest stays in English. No native speaker has read them yet. The Listen clip is in English, Pidgin and Hausa: the Hausa clip reads only the verdict and the first installer question, and a speech recogniser heard the verdict in it. No native speaker has checked it. The Yoruba and Igbo clips failed that check, so those pages play the English clip.

## What's next

- Read real quote photos from installers in Lagos and Abuja.
- Then have native speakers read the Pidgin, Hausa, Yoruba and Igbo text and Listen clips.

## Data and sources

Every number the engine uses lives in a data file with the page it came from and the date it was read ([`docs/DATA.md`](docs/DATA.md)).

- **Sunshine:** NASA POWER monthly all-sky irradiance for the 36 state capitals and Abuja, one file per city in [`data/irradiance/`](data/irradiance/). The data was obtained from NASA Langley Research Center's Prediction Of Worldwide Energy Resources (POWER) project, funded through the NASA Earth Science Division, Climatology API v2.10.2, read on 2026-12-12. The app never calls NASA at runtime.
- **Cities:** coordinates from Wikidata.
- **Petrol price:** National Bureau of Statistics, Premium Motor Spirit Price Watch.
- **Household survey:** Maina and Inuwa (2023), 109 solar homes in Maiduguri, figures from its abstract only, in [`data/household-study.json`](data/household-study.json).
- **Appliances and generators:** running and starting watts from makers' wattage charts, and litres per hour from generator spec pages.

## Tests

- **Golden cases:** 37 quotes in [`tests/golden/`](tests/golden/), each with its expected numbers worked out by hand or with a separate calculator, not by running the engine. [`tests/golden.test.ts`](tests/golden.test.ts) compares the engine with every one.
- **Unit tests** (Vitest) cover the engine, the config files, the samples, the English, Malay, Pidgin, Hausa, Yoruba and Igbo text, and the submission texts.
- **Public CI:** <a href="https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml"><img src="https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml/badge.svg" alt="CI"></a> GitHub Actions runs lint, types and every unit test on each push and pull request ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), with no secrets. Changes are listed in [`CHANGELOG.md`](CHANGELOG.md).
- **Browser tests** (Playwright) run every flow on WebKit as an iPhone 13 and on Chromium at 1440 px, including each sample from the landing page and from step 1, and check that no page scrolls sideways.

## Run it locally

Requires Node 22.

```bash
npm ci
npm run dev                       # http://localhost:3000
npm test                          # unit tests
npx playwright install webkit chromium
npm run build && npm run test:e2e # browser tests against a production build
```

Design decisions and how to roll each one back are in [`docs/decisions/`](docs/decisions/). How to report a wrong answer or send a change is in [`CONTRIBUTING.md`](CONTRIBUTING.md); security problems go through [`SECURITY.md`](SECURITY.md).

## Credits

Credits: Next.js, React, NASA POWER API, NBS petrol price data, Anthropic Claude API (the quote reader and Ask FitCarry), YarnGPT2 and uroman (the Hausa Listen voice), Claude Code (coding help).

## License

All rights reserved. See [LICENSE](LICENSE).
