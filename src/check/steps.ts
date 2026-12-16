// The three steps of the check and how the address picks one. Moving between steps is client state: the page changes the
// address with the History API (which Next.js keeps in step with useSearchParams), so no step waits on the server.

export const STEPS = ["items", "home", "result"] as const;
export type Step = (typeof STEPS)[number];

/** The comparison of two or more quotes comes after the three steps and is not one of them. */
export type View = Step | "compare";

export function asView(value: string | null): View {
  return value === "compare" || (STEPS as readonly string[]).includes(value ?? "") ? (value as View) : "items";
}

/**
 * The step the address asks for. A known `?sample=<id>` (the "Try a made-up quote" links) opens on the result straight
 * away, before the address is rewritten to `?step=result`; an unknown one opens on step 1. `?compare=<id>,<id>` does the
 * same for the comparison; `comparable` says whether it names enough known samples (null when the address has none).
 */
export function requestedView(step: string | null, sample: string | null, sampleIds: readonly string[], comparable: boolean | null = null): View {
  if (comparable !== null) return comparable ? "compare" : "items";
  if (sample !== null) return sampleIds.includes(sample) ? "result" : "items";
  return asView(step);
}

/** The address of a step on the same page. */
export function stepHref(pathname: string, step: View): string {
  return `${pathname}?step=${step}`;
}
