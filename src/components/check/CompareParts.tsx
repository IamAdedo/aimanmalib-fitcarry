"use client";

import type { ReactNode } from "react";
import type { Sample } from "@/check/samples";
import { Icon } from "@/components/Icon";

type T = (key: string, params?: Record<string, string | number>) => string;

/** Above a step or a result while more than one quote is held: which quote this is, and one way out. */
export function QuoteStrip({ n, count, t, children }: { n: number; count: number; t: T; children?: ReactNode }) {
  return (
    <div className="vs-strip" role="status">
      <p>{t("compare.strip", { n, count })}</p>
      {children}
    </div>
  );
}

/** Under a single result: add a second quote, or (on a made-up quote) set another made-up one next to it. */
export function CompareBlock({ t, onAdd, samples, onSample }: { t: T; onAdd: () => void; samples: Sample[]; onSample: (s: Sample) => void }) {
  return (
    <section className="vs-add" aria-labelledby="vs-add-title">
      <h2 id="vs-add-title" className="block__title">{t("compare.block.title")}</h2>
      <p>{t("compare.block.lead")}</p>
      <div className="vs-add__acts">
        <button type="button" className="btn btn--ghost" onClick={onAdd}>
          <Icon name="plus" />
          {t("compare.block.add")}
        </button>
      </div>
      {samples.length > 0 ? (
        <>
          <p>{t("compare.block.madeUp")}</p>
          <div className="vs-add__acts">
            {samples.map((s) => (
              <button type="button" className="btn btn--ghost" key={s.id} data-compare-with={s.id} onClick={() => onSample(s)}>
                {t(`samples.${s.id}.title`)}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
