// The three steps of the check and how the address picks one. Moving between steps is client state: the page changes the
// address with the History API (which Next.js keeps in step with useSearchParams), so no step waits on the server.

export const STEPS = ["items", "home", "result"] as const;
export type Step = (typeof STEPS)[number];

export function asStep(value: string | null): Step {
  return (STEPS as readonly string[]).includes(value ?? "") ? (value as Step) : "items";
}

/**
 * The step the address asks for. A known `?sample=<id>` (the "Try a made-up quote" links) opens on the result straight
 * away, before the address is rewritten to `?step=result`; an unknown one opens on step 1.
 */
export function requestedStep(step: string | null, sample: string | null, sampleIds: readonly string[]): Step {
  if (sample !== null) return sampleIds.includes(sample) ? "result" : "items";
  return asStep(step);
}

/** The address of a step on the same page. */
export function stepHref(pathname: string, step: Step): string {
  return `${pathname}?step=${step}`;
}
