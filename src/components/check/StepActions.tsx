"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { clearOfBar } from "@/check/clear-of-bar";

const SETTLE_MS = 150;

/**
 * The step's forward button. On a phone it sticks to the bottom of the screen (check.css .step__actions--stick),
 * so "Check this quote" is always in reach; any control that gets focus under it is scrolled clear.
 */
export function StepActions({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = ref.current;
    const step = bar?.parentElement;
    if (!bar || !step) return;
    const onFocus = (event: FocusEvent) => {
      const el = event.target;
      if (!(el instanceof Element) || bar.contains(el)) return;
      const clear = () => {
        const style = getComputedStyle(bar);
        // The field clears the bar by the bar's own top padding.
        const dy = clearOfBar(el.getBoundingClientRect(), bar.getBoundingClientRect(), style.position === "sticky", parseFloat(style.paddingTop) || 0);
        if (dy > 0) window.scrollBy(0, dy);
      };
      // WebKit scrolls a focused field into view after focusin, sometimes a frame or two later: check after both.
      requestAnimationFrame(clear);
      window.setTimeout(clear, SETTLE_MS);
    };
    step.addEventListener("focusin", onFocus);
    return () => step.removeEventListener("focusin", onFocus);
  }, []);
  return (
    <div className="step__actions step__actions--stick" ref={ref}>
      {children}
    </div>
  );
}
