"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/config/site";
import { formatMessage } from "@/i18n/format";
import { Icon } from "@/components/Icon";
import { Card } from "@/components/check/ResultParts";
import type { HeroTryView } from "./hero-try";

type Phase = "idle" | "lines" | "totals" | "result";

/** A plain left click with no key held: anything else (middle click, Ctrl, Cmd, Shift) keeps the link's own behaviour. */
function plainClick(e: MouseEvent): boolean {
  return e.button === 0 && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/**
 * Plays the hero's "Try a sample" inside the phone (docs/DECISIONS.md D21). Nothing is drawn until the link marked
 * data-hero-try is pressed, so the hero looks exactly as before; without JavaScript, or with a modified click, the link
 * still opens /check?sample=<id>. The steps and the result come from the server (hero-try.ts); no request is made here.
 */
export function HeroTry({ view, locale, href, stepMs, staggerMs }: { view: HeroTryView; locale: Locale; href: string; stepMs: number[]; staggerMs: number }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const screen = useRef<HTMLDivElement>(null);
  const t = useCallback((key: string, params?: Record<string, string | number>) => formatMessage(locale, key, params), [locale]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[data-hero-try]");
      if (!link || !plainClick(e)) return;
      // Caught on the way down, before next/link's own handler starts a navigation.
      e.preventDefault();
      e.stopPropagation();
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setPhase(still ? "result" : "lines");
    };
    document.addEventListener("click", onClick, true);
    // Marks the link once a press plays here (browser tests wait for it); until then it is the plain link.
    document.querySelectorAll<HTMLElement>("a[data-hero-try]").forEach((a) => (a.dataset.heroTry = "ready"));
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (phase === "lines" || phase === "totals") {
      const next: Phase = phase === "lines" ? "totals" : "result";
      const id = window.setTimeout(() => setPhase(next), stepMs[phase === "lines" ? 0 : 1] ?? 1000);
      return () => window.clearTimeout(id);
    }
  }, [phase, stepMs]);

  useEffect(() => {
    if (phase === "idle") return;
    const el = screen.current;
    if (!el) return;
    if (phase === "lines" || phase === "result") {
      el.focus({ preventScroll: true });
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.closest(".device")?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    }
  }, [phase]);

  const close = () => {
    setPhase("idle");
    document.querySelector<HTMLElement>("a[data-hero-try]")?.focus();
  };

  if (phase === "idle") return null;
  return (
    <div
      ref={screen}
      className={`try try--${phase}`}
      role="region"
      aria-label={t("landing.try.label")}
      tabIndex={-1}
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <p className="try__status" aria-live="polite">
        {phase === "lines" ? t("landing.try.reading") : phase === "totals" ? t("landing.try.adding") : t("landing.try.done")}
      </p>
      {phase === "lines" ? (
        <ul className="try__lines">
          {view.lines.map((l, i) => (
            <li key={i} className="try__line" style={{ animationDelay: `${i * staggerMs}ms` }}>
              <span className="try__qty">{t("landing.try.qty", { qty: l.qty })}</span>
              <span className="try__name">{l.name}</span>
              {l.spec ? <span className="try__spec">{l.spec}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {phase === "totals" ? (
        <dl className="try__totals">
          {view.totals.map((x, i) => (
            <div key={x.label} className="try__total" style={{ animationDelay: `${i * staggerMs}ms` }}>
              <dt>{x.label}</dt>
              <dd>{x.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {phase === "result" ? (
        <div className="try__result">
          <section className={`try__verdict try__verdict--${view.tone}`} aria-labelledby="try-verdict">
            <p className="try__lead">{view.lead}</p>
            <h2 id="try-verdict" className="try__title">
              <Icon name={view.tone} className="try__icon" />
              {view.verdict}
            </h2>
            {view.why ? (
              <p className="try__why">
                <strong>{view.why.title}:</strong> {view.why.text}
              </p>
            ) : null}
          </section>
          {view.card ? (
            <div className={`try__card try__card--${view.card.tone}`}>
              <Card card={view.card} t={t} sources={[]} />
            </div>
          ) : null}
          <div className="try__acts">
            <Link className="try__open" href={href} prefetch={false}>
              {t("landing.try.open")}
            </Link>
            <button type="button" className="try__back" onClick={close}>
              {t("landing.try.back")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
