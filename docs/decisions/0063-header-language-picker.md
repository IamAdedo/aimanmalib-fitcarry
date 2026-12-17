# 0063. A language picker in the header, and Pidgin on the landing page, home step and quote step

Status: accepted (2026-12-17)

Builds on ADR 0023 (Pidgin for short strings), ADR 0035 (Hausa, Yoruba and Igbo beta), ADR 0053 (the compact header)
and ADR 0057 (the anchor row).

## Context

The only way to change language was the list in the footer, at the end of a long page. A visitor who reads Pidgin first
had to scroll past the whole landing page to find it. Pidgin itself covered the result, the verdict, the installer
questions and Ask FitCarry, but the landing page, the home step and the quote step fell back to English: 223 of 640
strings were in Pidgin.

## Decision

- **Picker in the header of every page** (`src/components/LanguageSwitch.tsx` with `place="header"`, the same
  component the footer uses, looks the words up on the server; `LanguagePick.tsx` draws it): a native `details` disclosure, so it opens and its links work without JavaScript. The
  toggle is a 44 px pill with a drawn globe and the language's short name from `config/site.json` `localeShort`, and a
  sun-coloured "beta" tag while a partial language is chosen. The list names each language in itself, in the order of
  `config/site.json` `locales`, the current one marked, each row 44 px. With JavaScript the links return to the page as
  it is now, query included, so a result stays a result; a tap outside or Escape closes the list. Solid night with one
  hairline: no blur, no shadow, nothing sticky (the WebKit rules in `docs/DESIGN.md`). Printing hides it.
- **Where it sits.** Landing page: between the mark and "Check my quote"; its list opens from its own left edge so it
  stays on a 320 px screen. The landing header now keeps two rows up to 75 rem (it was 60 rem), because the mark, every
  anchor, the picker and the button fit on one line in Malay only from there. Check, share and reading pages: at the
  right of the night bar. On phones narrower than 24.5 rem the chevron goes and the bar's side padding narrows.
- **The footer list stays** as it was, for anyone who reaches the end of the page.
- **Pidgin strings** for the landing page, the home step, the quote step and quote reader, the sample notices, the
  appliance names and the footer: 209 more strings with the new beta tag, 432 of 641 in all. Written in the same spelling as the existing strings
  (ADR 0023: di, dey, wey, una). The real-quotes title stays in English because it spells the count in English words
  (`tests/landing-quotes.test.ts`). Pidgin stays labelled beta, in the picker and the footer; no string claims a native
  speaker has read it. The model's second reading (ADR 0032) has not been run on the new strings: it spends build money
  and this repository's live AI is called through the live site only.

## Checks

- `e2e/header-language.spec.ts`: at 320, 390 and 1440 px, on the landing page and a result, the toggle is at least
  44 px, opens after scrolling, lists every language in config order with 44 px rows inside the screen, adds no
  sideways scroll and closes on Escape; switching to Pidgin from a result keeps `/check?step=result`, shows the Pidgin
  verdict and the "beta" tag, and switching back removes the tag. Red before this change (no header picker).
- `tests/pidgin-pages.test.ts`: every landing, home-step and quote-step string is in Pidgin except the real-quotes title;
  Pidgin is still partial and labelled beta; every language has a short name. Red before this change.
- `e2e/masthead.spec.ts` (two rows below 75 rem, nothing cut at 768–1024 px in every language) and `e2e/languages.spec.ts`
  (footer order) are unchanged and pass.

## Way back

Remove `<LanguageSwitch place="header">` from `Masthead.tsx` and `SheetBar.tsx` and its header branch, delete `LanguagePick.tsx`, the
`.langpick` rules, `localeShort` and `footer.beta`, and put the one-line header back at 60 rem. The Pidgin strings can
stay or be removed key by key; missing keys fall back to English.
