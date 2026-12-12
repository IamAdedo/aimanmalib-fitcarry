# 0017. Hand-entered answers stay in the browser tab

- Status: accepted
- Date: 2026-12-12

## Context
The "Enter items yourself" flow has three steps (quote, home, result) with the step in the URL (`?step=`) so the phone's
Back button works. The answers must survive Back, Forward and a reload, and the product spec runs the engine in the
browser for an instant result. The spec does not say where the answers are kept.

## Decision
- The form state lives in `sessionStorage` under one key, for this tab only. Nothing from the hand-entry flow is sent to
  the server; the engine runs in the page.
- Empty number fields stay empty (`null`), which the engine reads as "the quote did not say" (ADR 0016).
- A main-part line where nothing was typed is left out of the check; protection and other lines count once added.
- Asking for the result before there is a quote line and an appliance shows the missing step with a short note.

## Consequences
- Closing the tab forgets the answers; a shared link (`/s/<id>`) is the way to keep a result.
- No personal data is stored on the server by this flow.

## Rollback
Replace `src/check/storage.ts` with another store; the rest of the flow only calls `readDraft` and `writeDraft`.
