"use client";

import { useEffect, useRef, useState } from "react";

/** Which ends of the anchor row hide more anchors: "after" until the row is measured, as it loads scrolled to the start. */
export type Cue = "none" | "before" | "after" | "both";

/** Pure so it can be tested: what the row's edges hide, from its scroll position and sizes (1 px slack for rounding). */
export function cueFor(scrollLeft: number, scrollWidth: number, clientWidth: number): Cue {
  const before = scrollLeft > 1;
  const after = scrollLeft + clientWidth < scrollWidth - 1;
  return before && after ? "both" : before ? "before" : after ? "after" : "none";
}

/** The header's anchors in a row that scrolls sideways on phones; data-cue tells the stylesheet which edge to fade (ADR 0057). */
export function AnchorRow({ label, links }: { label: string; links: { href: string; text: string }[] }) {
  const ref = useRef<HTMLElement>(null);
  const [cue, setCue] = useState<Cue>("after");
  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    const update = () => setCue(cueFor(nav.scrollLeft, nav.scrollWidth, nav.clientWidth));
    update();
    nav.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(nav);
    return () => {
      nav.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, []);
  return (
    <nav ref={ref} className="masthead__nav" aria-label={label} data-cue={cue}>
      {links.map((link) => (
        <a key={link.href} href={link.href}>
          {link.text}
        </a>
      ))}
    </nav>
  );
}
