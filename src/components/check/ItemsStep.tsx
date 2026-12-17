"use client";

import { useRef, useState } from "react";
import checkConfig from "@config/check.json";
import type { Category } from "@/engine";
import type { Reading } from "@/ai/reading";
import { linesFromReading, unconfirmed } from "@/check/from-reading";
import type { Catalog } from "@/check/catalog";
import type { Sample } from "@/check/samples";
import { emptyItem, type Draft, type ItemRow } from "@/check/draft";
import { Icon } from "@/components/Icon";
import { StepActions } from "./StepActions";
import { SampleChoices } from "@/components/SampleChoices";
import type { Locale } from "@/config/site";
import { NumberField, SelectField, TextField } from "./fields";
import { QuoteReader, type Applied } from "./QuoteReader";
import type { TryOurs } from "@/check/try-ours";

type T = (key: string, params?: Record<string, string | number>) => string;

function ItemFields({ row, catalog, t, set }: { row: ItemRow; catalog: Catalog; t: T; set: (patch: Partial<ItemRow>) => void }) {
  const num = (field: keyof ItemRow, label: string) => (
    <NumberField label={t(label)} value={row[field] as number | null | undefined} onValue={(v) => set({ [field]: v })} />
  );
  switch (row.category) {
    case "inverter":
      return (
        <>
          {num("kva", "check.items.kva")}
          {num("watts", "check.items.watts")}
          {num("systemVolts", "check.items.systemVolts")}
          {num("mpptMaxPvWatts", "check.items.mpptMaxPvWatts")}
        </>
      );
    case "battery":
      return (
        <>
          {num("volts", "check.items.volts")}
          {num("ah", "check.items.ah")}
          <SelectField
            label={t("check.items.chemistry")}
            value={row.chemistry}
            emptyLabel={t("check.items.unknown")}
            options={catalog.chemistries.map((c) => ({ value: c, label: t(`chemistry.${c}`) }))}
            onValue={(v) => set({ chemistry: v })}
          />
        </>
      );
    case "panel":
      return num("watts", "check.items.panelWatts");
    case "protection":
      return (
        <SelectField
          label={t("check.items.kind")}
          value={row.kind}
          emptyLabel={t("check.items.unknown")}
          options={catalog.protectionKinds.map((k) => ({ value: k, label: t(`protection.${k}`) }))}
          onValue={(v) => set({ kind: v })}
        />
      );
    default:
      return <TextField label={t("check.items.label")} value={row.label ?? ""} onValue={(v) => set({ label: v })} />;
  }
}

/** What the reader saw on the quote for this line; a line it was unsure about waits for the buyer. */
function ReadLine({ row, t, confirm }: { row: ItemRow; t: T; confirm: () => void }) {
  if (!row.read) return null;
  const source = row.read.source.trim();
  if (row.read.confirmed) {
    return source ? <p className="line__read">{t("check.reader.onQuote", { text: source })}</p> : null;
  }
  return (
    <div className="line__check">
      <p className="line__flag">
        <Icon name="warn" />
        {t("check.reader.checkThis")}
      </p>
      {source ? <p className="line__read">{t("check.reader.onQuote", { text: source })}</p> : null}
      <button type="button" className="btn btn--ghost line__ok" data-confirm={row.key} onClick={confirm}>
        <Icon name="pass" />
        {t("check.reader.confirm")}
      </button>
    </div>
  );
}

export function ItemsStep({
  draft,
  catalog,
  locale,
  t,
  update,
  onNext,
  readerOn = false,
  tryOurs = null,
  held = false,
  nextLabel,
  samples = catalog.samples,
}: {
  draft: Draft;
  catalog: Catalog;
  locale: Locale;
  t: T;
  update: (fn: (d: Draft) => Draft) => void;
  onNext: () => void;
  /** Offer "Read my quote" (server decides: config/limits.json aiEnabled and a key). Off = hand entry only. */
  readerOn?: boolean;
  /** "No quote to hand? Try ours" inside the reader (config/check.json tryOurs); null hides it. */
  tryOurs?: TryOurs | null;
  /** The URL asked for a later step while read lines still wait: open with the "still waiting" alert showing. */
  held?: boolean;
  nextLabel: string;
  /** Made-up quotes to offer; none while this is one of several quotes, because a sample brings its own home. */
  samples?: Sample[];
}) {
  const categories = checkConfig.categories as Category[];
  const [blocked, setBlocked] = useState(held);
  const manualRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLElement>(null);
  // Editing a read line is the buyer checking it, so it no longer waits for "This line is right".
  const setRow = (key: string, patch: Partial<ItemRow>) =>
    update((d) => ({
      ...d,
      items: d.items.map((r) => (r.key === key ? { ...r, ...patch, ...(r.read ? { read: { ...r.read, confirmed: true } } : {}) } : r)),
    }));
  const confirmRow = (key: string) => setRow(key, {});

  const apply = (reading: Reading): Applied => {
    const lines = linesFromReading(reading, catalog);
    if (!lines) return null;
    update((d) => ({ ...d, items: lines.items, quoteTotal: lines.quoteTotal ?? d.quoteTotal }));
    setBlocked(false);
    return { count: lines.items.length, low: unconfirmed(lines.items).length, notes: lines.notes };
  };

  const toManual = () => {
    const box = manualRef.current;
    box?.scrollIntoView({ block: "start" });
    box?.querySelector<HTMLElement>("input, select, button")?.focus({ preventScroll: true });
  };

  const next = () => {
    const first = unconfirmed(draft.items)[0];
    if (first) {
      setBlocked(true);
      formRef.current?.querySelector<HTMLElement>(`[data-confirm="${CSS.escape(first.key)}"]`)?.focus();
      return;
    }
    setBlocked(false);
    onNext();
  };
  const removeRow = (key: string) => update((d) => ({ ...d, items: d.items.filter((r) => r.key !== key) }));
  const addRow = (category: Category) => update((d) => ({ ...d, items: [...d.items, emptyItem(category)] }));

  return (
    <section className="step" aria-labelledby="step-title" ref={formRef}>
      <h1 id="step-title" className="step__title">{t("check.items.title")}</h1>
      <p className="step__lead">{t(readerOn ? "check.items.leadReader" : "check.items.lead")}</p>
      {readerOn || tryOurs ? (
        <div className="group">
          <QuoteReader t={t} apply={apply} onManual={toManual} ours={tryOurs} locale={locale} live={readerOn} />
        </div>
      ) : null}
      {samples.length > 0 ? (
        <div className="group">
          <SampleChoices samples={samples} pairs={catalog.realPairs} locale={locale} t={t} inPlace />
        </div>
      ) : null}

      <div className="manual" ref={manualRef}>
        {categories.map((category) => {
          const rows = draft.items.filter((r) => r.category === category);
          return (
            <div className="group" key={category}>
              <h2 className="group__title">
                <Icon name={category} />
                {t(`category.${category}`)}
              </h2>
              {rows.map((row) => (
                <fieldset className={row.read && !row.read.confirmed ? "line line--check" : "line"} key={row.key}>
                  <legend className="sr-only">{t(`category.${category}`)}</legend>
                  <ReadLine row={row} t={t} confirm={() => confirmRow(row.key)} />
                  <div className="line__grid">
                    <NumberField label={t("check.items.qty")} value={row.qty} onValue={(v) => setRow(row.key, { qty: v })} />
                    <ItemFields row={row} catalog={catalog} t={t} set={(p) => setRow(row.key, p)} />
                    <NumberField label={t("check.items.unitPrice")} value={row.unitPrice} onValue={(v) => setRow(row.key, { unitPrice: v })} />
                    {category === "protection" || category === "other" ? null : (
                      <NumberField
                        label={t("check.items.warrantyYears")}
                        value={row.warrantyYears}
                        onValue={(v) => setRow(row.key, { warrantyYears: v })}
                      />
                    )}
                  </div>
                  <button type="button" className="line__remove" onClick={() => removeRow(row.key)}>
                    <Icon name="remove" />
                    {t("check.items.remove")}
                  </button>
                </fieldset>
              ))}
              <button type="button" className="btn btn--ghost btn--add" onClick={() => addRow(category)}>
                <Icon name="plus" />
                {t("check.items.add")}: {t(`category.${category}`)}
              </button>
            </div>
          );
        })}
      </div>

      <div className="group">
        <NumberField label={t("check.items.quoteTotal")} value={draft.quoteTotal} onValue={(v) => update((d) => ({ ...d, quoteTotal: v }))} />
      </div>

      {blocked && unconfirmed(draft.items).length > 0 ? (
        <p className="hint hint--alert" role="alert">
          {t("check.reader.needConfirm")}
        </p>
      ) : null}
      <StepActions>
        <button type="button" className="btn btn--primary" onClick={next}>
          {nextLabel}
          <Icon name="next" />
        </button>
      </StepActions>
    </section>
  );
}
