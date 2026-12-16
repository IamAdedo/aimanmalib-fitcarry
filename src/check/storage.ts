// The form is kept in this browser tab only (sessionStorage), so the phone's Back button and a reload keep the answers.
// Nothing is sent to the server by the hand-entry flow.
import { asCompareSet, type CompareSet } from "./compare";
import type { Draft } from "./draft";

const KEY = "fitcarry.draft.v1";
/** The other quotes of a comparison; absent when there is only one. */
const SET_KEY = "fitcarry.compare";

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

export function readCompareSet(): CompareSet | null {
  try {
    return asCompareSet(JSON.parse(window.sessionStorage.getItem(SET_KEY) ?? "null"));
  } catch {
    return null;
  }
}

export function writeCompareSet(set: CompareSet | null): void {
  try {
    if (set) window.sessionStorage.setItem(SET_KEY, JSON.stringify(set));
    else window.sessionStorage.removeItem(SET_KEY);
  } catch {
    // As above: the comparison still works until the page is reloaded.
  }
}
