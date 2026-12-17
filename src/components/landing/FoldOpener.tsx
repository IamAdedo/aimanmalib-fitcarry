"use client";

import { useEffect } from "react";

/** The folded part an in-page link points at: the target itself inside a fold, or a part whose fold is its own child. */
export function foldFor(target: Element | null): HTMLDetailsElement | null {
  if (!target) return null;
  return target.closest<HTMLDetailsElement>("details.part-fold") ?? target.querySelector<HTMLDetailsElement>(":scope > details.part-fold");
}

/** Opens a folded part when the page is reached with its #anchor or one of the header's anchors is tapped, and every fold
 *  before printing, as the result page does (ADR 0056, 0061). */
export function FoldOpener() {
  useEffect(() => {
    const open = (hash: string) => {
      const id = decodeURIComponent(hash.replace(/^#/, ""));
      const fold = id ? foldFor(document.getElementById(id)) : null;
      if (fold) fold.open = true;
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href^='#']");
      if (link) open(link.getAttribute("href") ?? "");
    };
    const onHash = () => open(window.location.hash);
    const onPrint = () => {
      for (const fold of document.querySelectorAll<HTMLDetailsElement>("details.part-fold")) fold.open = true;
    };
    onHash();
    window.addEventListener("beforeprint", onPrint);
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("beforeprint", onPrint);
    };
  }, []);
  return null;
}
