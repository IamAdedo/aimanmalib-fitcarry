# FitCarry

**Will your solar quote carry your home? Check before you pay.**

FitCarry is a free checker for people in Nigeria who hold a home solar quote from an installer. You upload the quote (photo, PDF
or pasted text), confirm the items it lists, pick your appliances and your city, and get one of three answers: *Looks right*,
*Check before you pay* or *Don't pay yet*. Each answer comes with the numbers behind it, what to add, and questions to ask your
installer.

Built for **Zura Hack: Beta Edition** (AI and agents track).

> Status: under construction. The live site and the judge path will be listed here as they ship.

## How it works

- **The AI reads.** A language model turns the quote into a structured list of components. You confirm or edit every row.
- **The engine decides.** A deterministic TypeScript engine checks the system against your household load and your city's monthly
  sunshine from NASA's Prediction of Worldwide Energy Resources project. Every number on the results page comes from the engine, with its formula and source.

Design decisions and their rollback steps are in [`docs/decisions/`](docs/decisions/).

## Run locally

Requires Node 22.

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # unit tests
bash scripts/gerbang-ujian.sh   # lint, typecheck, tests, build
```

## Credits

- [Next.js](https://nextjs.org/), [React](https://react.dev/) and [TypeScript](https://www.typescriptlang.org/)
- [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and
  [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) fonts (SIL Open Font License), via
  [Fontsource](https://fontsource.org/)
- [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/) for testing
- Solar irradiance data: obtained from NASA Langley Research Center's [Prediction Of Worldwide Energy Resources](https://power.larc.nasa.gov/)
  project, funded through the NASA Earth Science Division; Climatology API v2.10.2, read 2026-12-12
- City coordinates from [Wikidata](https://www.wikidata.org/); petrol price from the National Bureau of Statistics; appliance and
  generator figures from the makers' published charts (sources per row in [`docs/DATA.md`](docs/DATA.md))
- Claude API by [Anthropic](https://www.anthropic.com/) for reading quotes (planned)
- Built with [Claude Code](https://claude.com/claude-code)

## License

All rights reserved. See [LICENSE](LICENSE).
