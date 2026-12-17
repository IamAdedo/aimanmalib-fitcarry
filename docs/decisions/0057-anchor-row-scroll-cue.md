# 0057. The phone anchor row fades the edge that hides more anchors

Status: accepted (2026-12-17)

## Context

Below 960 px the landing header's anchors sit in a row that scrolls sideways inside itself (ADR 0053). On an iPhone 13
the last anchor showed as "Ques" against the screen edge with nothing to say the row goes on, so it read as a cut rather
than as more to scroll to. A side-by-side look at the live site and the strongest competing entry on an iPhone 13 named
this as the weakest part of our first screen.

## Decision

- `src/components/landing/AnchorRow.tsx` renders the anchors and sets `data-cue` to `after`, `before`, `both` or `none`
  from the row's scroll position and size (`cueFor`, a pure function), on scroll and on resize. Server markup starts at
  `after`, which is what a row at its start shows, so the cue is there before scripts load.
- `src/app/landing-masthead.css` turns the cue into a still `mask-image`: the edge that hides anchors fades over six
  spacing units; at 960 px and wider, where the anchors sit on one line, there is no mask. The mask never animates and
  nothing blurs (the WebKit crash trap with animated filters).
- Hiding a scrollbar is kept: a fade is the usual cue on phones and it costs no height.

## Consequences

- `tests/anchor-row.test.ts` checks `cueFor`; `e2e/masthead.spec.ts` checks on an iPhone 13 and at 320 px that the last
  anchor starts past the row's edge with the end faded, that both ends fade mid-row, that only the start fades at the end
  with the last anchor whole, and that a 1440 px window has no mask.
- Rollback: drop the cue block in the stylesheet; the row behaves as in ADR 0053.
