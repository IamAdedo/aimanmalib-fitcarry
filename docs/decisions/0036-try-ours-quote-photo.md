# 0036 "No quote to hand? Try ours": one tap sends our made-up quote photo to the live reader

Status: accepted (2026-12-14)

Builds on ADR 0001 (the reader only reads) and the reader limits in `config/limits.json`.

## Context

The quote reader is the first thing a judge or a new visitor wants to see, but most of them have no solar quote on
their phone. The made-up samples open a result at once and skip the reader entirely, so the reader was the part
people were least likely to try.

## Decision

- Inside "Read my quote" a button "No quote to hand? Try ours" fetches a photo of the made-up sample A quote (cut from
  `eval/extract/docs/a-photo.jpg` by `scripts/make-try-photo.ts`, about 74 KB) and sends it to `/api/extract` like a
  photo the buyer took. The same IP limit, daily cost cap and cache apply; nothing new is spent outside them.
- After the read, the small picture of the photo sits beside the line count, and every line keeps its "On the quote"
  words, so the buyer can hold each line up to the paper.
- When the reader is at its limit, refuses or the photo cannot be fetched, the lines come from the model's kept
  reading of the same made-up quote (`data/samples/read-a.json`) and the panel says so with the date of that reading.
  The check never looks live when it is not.
- When the reader is switched off (`config/limits.json aiEnabled` false, or no key), the panel shows "Try ours" alone,
  without the three ways to send a quote; the tap fetches nothing and calls nothing, and the saved reading fills the
  lines with the same label. The judge path in the README works either way.
- Every setting (paths, crop, widths, size cap, which saved reading, the switch) lives in `config/check.json tryOurs`.

## Way back

Set `tryOurs.enabled` to false: the button disappears and "Read my quote" is the three ways it had before.
