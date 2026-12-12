# 0019 Landing page: a real result in a phone, then the story on paper

Status: accepted (2026-12-12)

## Context

Judges and buyers landed on a single headline with a button and three sample links. Nothing on the first screen showed
what FitCarry gives back, and the questions a buyer asks (what data, what it cannot do, is my quote kept) had no answer
on the site.

## Decision

- The first screen keeps the night sky and the sun (ADR 0012) and adds a phone frame holding a real screenshot of sample
  A's result from the live site. On a phone the order is title, buttons, phone, then the longer lead, so the verdict is
  in the first screen. The frame is CSS; the picture is a plain `<img>` (no resizing service).
- Below the hero the page sits on the same paper sheet as the check: How it works (a real three-step sequence, so
  numbered), samples, What you get, Why it matters, Data we use, Questions (native `<details>`), Honest limits, and a
  closing call back on night.
- Figures in Why it matters and Data we use are computed at render from the files the engine uses (`data/fuel.json`,
  `data/generators.json`, `data/irradiance/<city>.json`, the catalog counts). `config/landing.json` only chooses the city,
  the generator size, the hero sample, the screenshot files and which message keys each list shows.
- Screenshots are per language (`public/landing/result-{phone,desktop}-{en,ms}.png`), taken by `scripts/readme-shots.ts`
  clicking the real sample button. Retake them after a deploy that changes the result page.
- One moving moment: the sun settles behind the horizon on load (`transform` only, off under reduced motion). No blur,
  no backdrop filter, nothing sticky in the header.

## Rollback

Revert the landing commit (page, `src/components/landing/`, `src/landing/`, `src/app/landing.css`, `config/landing.json`,
`public/landing/`, `landing.*` messages), or `bash deploy/deploy.sh --rollback` on the host.
