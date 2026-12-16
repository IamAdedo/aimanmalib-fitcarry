# Contributing to FitCarry

Thanks for taking a look. FitCarry was built for **Zura Hack: Beta Edition** and is still being judged, so the code on `main` stays as it was submitted until the results are out. Issues are welcome now; pull requests are read but not merged until then, and Dependabot pull requests wait too.

## Reporting a wrong answer

The most useful issue is a quote that got the wrong answer. Use the "Wrong answer on a quote" form and include:

- the quote lines as you typed them (or a share link from "Make a share link"), with names and phone numbers removed;
- the house: appliances, city, night hours, grid hours;
- the answer you got and the answer you expected, and why.

Please do not upload quotes with a person's name, address or phone number on them.

## Working on the code

Requires Node 22 (see `.nvmrc`).

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # unit tests, including the golden cases
npm run lint
npm run typecheck
```

- Every threshold, list and text lives in `config/`, `data/`, `messages/` or `prompts/`. Code reads them; it does not hold them. A change to a number is a change to a file there, with its source.
- Text the visitor sees goes in `messages/en.json` and `messages/ms.json` together.
- An engine change needs a golden case in `tests/golden/` whose expected numbers were worked out without running the engine.
- A change to a decision in `docs/decisions/` is a new record that says which one it replaces and why.
- Commits are small, in English, and say what changed and why.

## Code of conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
