# 0012. Visual design tokens

- Status: accepted
- Date: 2026-12-10

## Context
Buyers read results on phones, often outdoors. Status must be clear without relying on colour alone.

## Decision
- Tokens live in `config/brand.json`: night `#0E1A2B`, sun `#F6B51E`, paper `#FBF8F1`, pass `#1E7F4F`, warn `#9A5B00`,
  fail `#B3261E`.
- Headings use Bricolage Grotesque; body text uses Atkinson Hyperlegible. Both are SIL OFL and self-hosted (no runtime font
  requests).
- Every status is shown as colour, icon and word together.
- Values may be adjusted only to pass WCAG AA contrast, and each adjustment is recorded in a new record.

## Consequences
- The CSS reads colours from custom properties generated from config; no colour literals in components.

## Rollback
Change the token values in `config/brand.json`.
