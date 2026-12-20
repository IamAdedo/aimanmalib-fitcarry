# Changelog

All notable changes to FitCarry are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Live check of the hero sample run (docs/eval/live-check-2026-12-20.md): in WebKit on an iPhone 13 the sample plays inside the phone on the live site, with 0 page errors.

## [0.2.2] - 2026-12-20

README wording and the usage count's own-run windows.

### Changed

- "Judges in 2 minutes" step 2 (README and README.ms) now says the quote reader marks a line "Check this" only when it is unsure of it, since the sample reading can come back with all 4 lines sure.
- `data/own-runs.json` gains the windows of the 20 Dec live checks, so the usage count leaves them out.

## [0.2.1] - 2026-12-20

The sample run in the hero phone, and pictures re-checked against the live site.

### Changed

- "Try a sample" at the top of the landing page now runs made-up sample A inside the phone: the quote's lines, the three totals, then the verdict and the first check, worked out by the same engine as the full check. "Open the full check" opens the whole result; without JavaScript, or with a middle or Ctrl click, the button opens the full check as before.
- The Pidgin landing page now carries the sample run's labels too, and the in-phone check card is styled without borrowing the result page's class names, so coming from the landing page never restyles the full check.
- The README and landing-page pictures were taken again from the live site on 20 Dec; the result page and README pictures came out the same, byte for byte, and the How it works result step and the Ask picture were refreshed.
- Dependabot opens no pull requests while the entry is being judged.

## [0.2.0] - 2026-12-19

The build the Zura Hack: Beta Edition judges see.

### Added

- "We checked five real quotes" near the top of the landing page: one slip per public quote in `data/real-quotes/` with the engine's answer.
- How it works shows a real screen for each step, and What you get shows three large pieces of one result with numbered notes.
- Why it matters draws Lagos's twelve months of sunshine and one night on the generator, and quotes one household survey from Maiduguri.
- A language picker in the header of every page; Pidgin covers the landing page, the home step and the quote step, and Ask FitCarry answers in Pidgin on the Pidgin page.
- A Hausa Listen clip that passed the voice check. Yoruba and Igbo stay text only, because no voice tried so far passed it.
- Pages opened once open again without a connection, and the site has app icons.
- Hardening headers on every response and a red-team script for the reader and Ask FitCarry.
- README screenshots of four steps on a phone, taken from the live site by `scripts/readme-flow-shots.ts`; contributing guide, code of conduct, security policy, issue and pull request templates, and Dependabot settings.
- Compare quotes: two or three quotes for one home, with one line per quote on every check, what each costs once it is big enough at its own prices, and which does best. "Compare two made-up quotes for one house" opens an example.
- `/how-it-works`: a made-up quote worked out sum by sum, every check in words, the sources and dated shop prices, and what is kept for how long, under a sky of 37 cities sized by their dullest month.
- `/about`: who builds FitCarry, who pays, and its answers to five quotes posted in public in Nigeria.

### Changed

- The result answers first: the verdict and its reason, then what to change and what to ask the installer, then only the checks that need a look.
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
