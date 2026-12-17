"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

export type PickItem = { locale: string; name: string; current: boolean };

/** The header's language picker: a native disclosure, so it opens and its plain links work without JavaScript. With
 *  JavaScript the links return to the page as it is now (query included, so a result stays a result), and a tap outside
 *  or Escape closes it. Nothing blurs and nothing is sticky (the WebKit rules in docs/DESIGN.md). */
export function LanguagePick({ items, path, short, beta, label }: { items: PickItem[]; path: string; short: string; beta?: string; label: string }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [here, setHere] = useState(path);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onToggle = () => {
      if (el.open) setHere(location.pathname + location.search);
    };
    const onPointer = (e: PointerEvent) => {
      if (el.open && !el.contains(e.target as Node)) el.open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    el.addEventListener("toggle", onToggle);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("toggle", onToggle);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <details className="langpick" ref={box}>
      <summary className="langpick__toggle" aria-label={label}>
        <Icon name="globe" className="langpick__icon" />
        <span className="langpick__code">{short}</span>
        {beta ? <span className="langpick__beta">{beta}</span> : null}
        <Icon name="down" className="langpick__chevron" />
      </summary>
      <ul className="langpick__list">
        {items.map((item) => (
          <li key={item.locale}>
            {item.current ? (
              <span aria-current="true" lang={item.locale}>
                {item.name}
                <Icon name="pass" className="langpick__tick" />
              </span>
            ) : (
              <a href={`/lang/${item.locale}?next=${encodeURIComponent(here)}`} lang={item.locale} hrefLang={item.locale} rel="nofollow">
                {item.name}
              </a>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
