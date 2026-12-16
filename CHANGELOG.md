# Changelog

All notable changes to FitCarry are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- README screenshots of four steps on a phone, taken from the live site by `scripts/readme-flow-shots.ts`; contributing guide, code of conduct, security policy, issue and pull request templates, and Dependabot settings.
- Compare quotes: two or three quotes for one home, with one line per quote on every check, what each costs once it is big enough at its own prices, and which does best. "Compare two made-up quotes for one house" opens an example.
- `/how-it-works`: a made-up quote worked out sum by sum, every check in words, the sources and dated shop prices, and what is kept for how long, under a sky of 37 cities sized by their dullest month.
- `/about`: who builds FitCarry, who pays, and its answers to five quotes posted in public in Nigeria.

### Changed

- The AI spend cap per day is $8 and a visitor can have 10 quotes read per day; the $40 total is unchanged.

## [0.1.0] - 2026-12-15

First release, built for Zura Hack: Beta Edition.

### Added

- A fixed rules engine in TypeScript that runs up to 11 checks on a home solar quote (carry and starting surge, night battery, panels in the dullest month, voltage match, safety parts, warranty, charge controller, payback) and gives one of three answers: *Looks right*, *Check before you pay* or *Don't pay yet*.
- Monthly sunshine from NASA POWER for 37 Nigerian cities, kept in `data/` with its source and date.
- The quote reader: a photo, a PDF or pasted text becomes quote lines, each with the words it read, and the buyer confirms every line before anything is judged. "No quote to hand? Try ours" sends a photo of a made-up quote to the reader in one tap.
- The fix under every result: which parts to add and what each adds to the price, then the questions to send the installer on WhatsApp.
- Ask FitCarry: questions about the result, answered from the engine's numbers after it runs the checks again.
- Share links that keep a result for 30 days.
- English and Bahasa Melayu, Pidgin (beta) for the whole result, and Hausa, Yoruba and Igbo (beta) for the verdict, the installer questions and the main buttons.
- A Listen clip of the sample result in English and Pidgin, with its transcript on the page.
- A dark look that follows the phone or computer setting.
- 37 golden cases with numbers worked out by hand, unit tests, and browser tests on WebKit (iPhone 13) and Chromium.
- Public CI on GitHub Actions: lint, types and unit tests on every push and pull request once the repository is public.
