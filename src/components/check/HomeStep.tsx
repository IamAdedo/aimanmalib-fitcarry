"use client";

import { useState } from "react";
import checkConfig from "@config/check.json";
import type { Grid } from "@/engine";
import type { Catalog } from "@/check/catalog";
import { loadFromAppliance, newKey, presetLoads, type Draft, type FuelAnswer, type LoadRow } from "@/check/draft";
import { Icon } from "@/components/Icon";
import { StepActions } from "./StepActions";
import { NumberField, SelectField, Stepper, TextField } from "./fields";

type T = (key: string, params?: Record<string, string | number>) => string;
type Update = (fn: (d: Draft) => Draft) => void;

function loadName(row: LoadRow, t: T): string {
  return row.other ? row.other.name : t(`appliance.${row.id}`);
}

function AppliancePicker({ draft, catalog, t, update }: { draft: Draft; catalog: Catalog; t: T; update: Update }) {
  const countOf = (id: string) => draft.loads.find((l) => l.id === id)?.qty ?? 0;
  const setCount = (id: string, qty: number) =>
    update((d) => {
      const has = d.loads.some((l) => l.id === id);
      const appliance = catalog.appliances.find((a) => a.id === id);
      if (!has && appliance && qty > 0) return { ...d, loads: [...d.loads, { ...loadFromAppliance(appliance), qty }] };
      return { ...d, loads: d.loads.map((l) => (l.id === id ? { ...l, qty } : l)).filter((l) => l.qty > 0) };
    });
  return (
    <div className="picker">
      {catalog.groups.map((group) => (
        <div className="picker__group" key={group}>
          <h3 className="picker__title">
            <Icon name={group} />
            {t(`group.${group}`)}
          </h3>
          <ul className="picker__list">
            {catalog.appliances
              .filter((a) => a.group === group)
              .map((a) => {
                const name = t(`appliance.${a.id}`);
                const count = countOf(a.id);
                return (
                  <li className={count > 0 ? "tile tile--on" : "tile"} key={a.id}>
                    <span className="tile__name">
                      {name}
                      <span className="tile__watts">{a.watts} W</span>
                    </span>
                    <Stepper
                      count={count}
                      max={checkConfig.maxQty}
                      onCount={(n) => setCount(a.id, n)}
                      addLabel={t("check.home.add", { name })}
                      lessLabel={t("check.home.less", { name })}
                    />
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function OtherAppliance({ t, update }: { t: T; update: Update }) {
  const [name, setName] = useState("");
  const [watts, setWatts] = useState<number | null>(null);
  const [formKey, setFormKey] = useState(0);
  const ok = name.trim() !== "" && watts !== null && watts > 0 && watts <= checkConfig.maxOtherWatts;
  return (
    <div className="other" key={formKey}>
      <h3 className="picker__title">
        <Icon name="other" />
        {t("check.home.other")}
      </h3>
      <div className="other__row">
        <TextField label={t("check.home.otherName")} value={name} onValue={setName} />
        <NumberField label={t("check.home.otherWatts")} value={watts} onValue={setWatts} />
        <button
          type="button"
          className="btn btn--ghost"
          disabled={!ok}
          onClick={() => {
            update((d) => ({
              ...d,
              loads: [...d.loads, { id: newKey("other"), qty: 1, dayHours: 4, nightHours: 4, other: { name: name.trim(), watts: watts as number } }],
            }));
            setName("");
            setWatts(null);
            setFormKey((k) => k + 1);
          }}
        >
          <Icon name="plus" />
          {t("check.home.otherAdd")}
        </button>
      </div>
    </div>
  );
}

function SelectedList({ draft, t, update }: { draft: Draft; t: T; update: Update }) {
  const set = (id: string, patch: Partial<LoadRow>) =>
    update((d) => ({ ...d, loads: d.loads.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const clampHours = (v: number | null) => Math.min(checkConfig.maxHoursPerDay, v ?? 0);
  if (!draft.loads.length) return <p className="hint">{t("check.home.selectedEmpty")}</p>;
  return (
    <ul className="selected">
      {draft.loads.map((l) => {
        const name = loadName(l, t);
        return (
          <li className="selected__row" key={`${l.id}-${draft.presetId ?? ""}`}>
            <span className="selected__name">
              <strong>{l.qty} ×</strong> {name}
            </span>
            <NumberField label={t("check.home.dayHours")} value={l.dayHours} onValue={(v) => set(l.id, { dayHours: clampHours(v) })} />
            <NumberField label={t("check.home.nightHours")} value={l.nightHours} onValue={(v) => set(l.id, { nightHours: clampHours(v) })} />
            <button
              type="button"
              className="icon-btn"
              aria-label={t("check.home.remove", { name })}
              onClick={() => update((d) => ({ ...d, loads: d.loads.filter((x) => x.id !== l.id) }))}
            >
              <Icon name="remove" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function FuelFields({ draft, catalog, t, update }: { draft: Draft; catalog: Catalog; t: T; update: Update }) {
  const fuel = draft.fuel;
  const setFuel = (f: FuelAnswer) => update((d) => ({ ...d, fuel: f }));
  return (
    <fieldset className="choice">
      <legend>{t("check.home.fuel")}</legend>
      <div className="segmented" role="radiogroup">
        {(["spend", "generator"] as const).map((mode) => (
          <label key={mode} className="segmented__opt">
            <input
              type="radio"
              name="fuel-mode"
              checked={fuel.mode === mode}
              onChange={() => setFuel(mode === "spend" ? { mode, weeklySpend: null } : { mode, generatorKva: null, hoursPerDay: null })}
            />
            <span>{t(mode === "spend" ? "check.home.fuelSpend" : "check.home.fuelGenerator")}</span>
          </label>
        ))}
      </div>
      {fuel.mode === "spend" ? (
        <NumberField label={t("check.home.fuelWeekly")} value={fuel.weeklySpend} onValue={(v) => setFuel({ mode: "spend", weeklySpend: v })} />
      ) : (
        <div className="pair">
          <SelectField
            label={t("check.home.generatorKva")}
            value={fuel.generatorKva === null ? null : String(fuel.generatorKva)}
            emptyLabel={t("check.home.pick")}
            options={catalog.generator.sizesKva.map((k) => ({ value: String(k), label: `${k} kVA` }))}
            onValue={(v) => setFuel({ ...fuel, generatorKva: v === null ? null : Number(v) })}
          />
          <NumberField label={t("check.home.generatorHours")} value={fuel.hoursPerDay} onValue={(v) => setFuel({ ...fuel, hoursPerDay: v })} />
          <p className="hint">
            {t("check.home.fuelPrice", { price: catalog.petrol.nairaPerLitre, publisher: catalog.petrol.publisher, period: catalog.petrol.period })}
          </p>
        </div>
      )}
    </fieldset>
  );
}

export function HomeStep({ draft, catalog, t, update, onNext, nextLabel }: { draft: Draft; catalog: Catalog; t: T; update: Update; onNext: () => void; nextLabel: string }) {
  return (
    <section className="step" aria-labelledby="step-title">
      <h1 id="step-title" className="step__title">{t("check.home.title")}</h1>
      <p className="step__lead">{t("check.home.lead")}</p>

      <div className="group">
        <h2 className="group__title">{t("check.home.presets")}</h2>
        <div className="presets">
          {catalog.presets.map((p) => (
            <button
              type="button"
              key={p.id}
              className={draft.presetId === p.id ? "preset preset--on" : "preset"}
              aria-pressed={draft.presetId === p.id}
              onClick={() => update((d) => ({ ...d, presetId: p.id, loads: presetLoads(catalog, p.id) }))}
            >
              {t(`preset.${p.id}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="group">
        <h2 className="group__title">{t("check.home.appliances")}</h2>
        <AppliancePicker draft={draft} catalog={catalog} t={t} update={update} />
        <OtherAppliance t={t} update={update} />
      </div>

      <div className="group">
        <h2 className="group__title">{t("check.home.selected")}</h2>
        <SelectedList draft={draft} t={t} update={update} />
      </div>

      <div className="group">
        <h2 className="group__title">{t("check.home.where")}</h2>
        <SelectField
          label={t("check.home.city")}
          value={draft.cityId}
          options={catalog.cities.map((c) => ({ value: c.id, label: c.name === c.state ? c.name : `${c.name}, ${c.state}` }))}
          onValue={(v) => v && update((d) => ({ ...d, cityId: v }))}
        />
        <p className="hint">{t("check.home.cityHint")}</p>
        <NumberField
          label={t("check.home.nightHoursAll")}
          value={draft.nightHours}
          onValue={(v) => update((d) => ({ ...d, nightHours: Math.min(checkConfig.maxHoursPerDay, v ?? catalog.nightHoursDefault) }))}
        />
        <fieldset className="choice">
          <legend>{t("check.home.grid")}</legend>
          <div className="segmented">
            {catalog.grids.map((g) => (
              <label key={g} className="segmented__opt">
                <input type="radio" name="grid" checked={draft.grid === g} onChange={() => update((d) => ({ ...d, grid: g as Grid }))} />
                <span>{t(`grid.${g}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <FuelFields draft={draft} catalog={catalog} t={t} update={update} />
      </div>

      <StepActions>
        <button type="button" className="btn btn--primary" onClick={onNext}>
          {nextLabel}
          <Icon name="next" />
        </button>
      </StepActions>
    </section>
  );
}
