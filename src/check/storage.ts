// The form is kept in this browser tab only (sessionStorage), so the phone's Back button and a reload keep the answers.
// Nothing is sent to the server by the hand-entry flow.
import type { Draft } from "./draft";

const KEY = "fitcarry.draft.v1";

export function readDraft(): Draft | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Draft;
    return value && value.version === 1 && Array.isArray(value.items) && Array.isArray(value.loads) ? value : null;
  } catch {
    return null;
  }
}

export function writeDraft(draft: Draft): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Private mode or a full store: the form still works, it just forgets on reload.
  }
}
