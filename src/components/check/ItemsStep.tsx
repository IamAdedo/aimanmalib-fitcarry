"use client";

import checkConfig from "@config/check.json";
import type { Category } from "@/engine";
import type { Catalog } from "@/check/catalog";
import { emptyItem, type Draft, type ItemRow } from "@/check/draft";
import { Icon } from "@/components/Icon";
import { SampleChoices } from "@/components/SampleChoices";
import type { Locale } from "@/config/site";
import { NumberField, SelectField, TextField } from "./fields";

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

export function ItemsStep({
  draft,
  catalog,
  locale,
  t,
  update,
  onNext,
}: {
  draft: Draft;
  catalog: Catalog;
  locale: Locale;
  t: T;
  update: (fn: (d: Draft) => Draft) => void;
  onNext: () => void;
}) {
  const categories = checkConfig.categories as Category[];
  const setRow = (key: string, patch: Partial<ItemRow>) =>
    update((d) => ({ ...d, items: d.items.map((r) => (r.key === key ? { ...r, ...patch } : r)) }));
  const removeRow = (key: string) => update((d) => ({ ...d, items: d.items.filter((r) => r.key !== key) }));
  const addRow = (category: Category) => update((d) => ({ ...d, items: [...d.items, emptyItem(category)] }));

  return (
    <section className="step" aria-labelledby="step-title">
      <h1 id="step-title" className="step__title">{t("check.items.title")}</h1>
      <p className="step__lead">{t("check.items.lead")}</p>
      <div className="group">
        <SampleChoices samples={catalog.samples} locale={locale} t={t} />
      </div>

      {categories.map((category) => {
        const rows = draft.items.filter((r) => r.category === category);
        return (
          <div className="group" key={category}>
            <h2 className="group__title">
              <Icon name={category} />
              {t(`category.${category}`)}
            </h2>
            {rows.map((row) => (
              <fieldset className="line" key={row.key}>
                <legend className="sr-only">{t(`category.${category}`)}</legend>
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

      <div className="group">
        <NumberField label={t("check.items.quoteTotal")} value={draft.quoteTotal} onValue={(v) => update((d) => ({ ...d, quoteTotal: v }))} />
      </div>

      <div className="step__actions">
        <button type="button" className="btn btn--primary" onClick={onNext}>
          {t("check.items.next")}
          <Icon name="next" />
        </button>
      </div>
    </section>
  );
}
