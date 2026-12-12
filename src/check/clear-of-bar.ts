/**
 * How far to scroll so a focused control is not hidden under the step's button bar, which sticks to the bottom
 * of the screen on phones. WebKit ignores scroll-margin when it scrolls a focused field into view, so the flow
 * corrects the scroll itself (same trap as a sticky header). Returns 0 when the bar is not stuck or nothing overlaps.
 */
export type Box = { top: number; bottom: number };

export function clearOfBar(target: Box, bar: Box, barIsSticky: boolean, gap: number): number {
  if (!barIsSticky) return 0;
  const overlap = target.bottom + gap - bar.top;
  if (overlap <= 0) return 0;
  // Never push the control's top off the top of the screen.
  return Math.max(0, Math.min(overlap, target.top - gap));
}
