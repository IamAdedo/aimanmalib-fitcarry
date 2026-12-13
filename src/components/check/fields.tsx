"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/Icon";

/** Parses what a phone keyboard types ("1,200", "4.5", "") into a number, or null when empty or unreadable. */
export function parseNumber(text: string): number | null {
  const clean = text.replace(/[,\s₦]/g, "");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function NumberField({
  label,
  value,
  onValue,
  placeholder,
  suffix,
}: {
  label: string;
  value: number | null | undefined;
  onValue: (v: number | null) => void;
  placeholder?: string;
  suffix?: string;
}) {
  const id = useId();
  // The typed text is kept as typed ("4." while typing 4.5); the number goes up to the form.
  const [text, setText] = useState(value === null || value === undefined ? "" : String(value));
  // A value set from outside (the quote reader fills the total) replaces the text; the field's own typing does not.
  const [seen, setSeen] = useState(value ?? null);
  if ((value ?? null) !== seen) {
    setSeen(value ?? null);
    setText(value === null || value === undefined ? "" : String(value));
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__box">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          onChange={(e) => {
            const parsed = parseNumber(e.target.value);
            setText(e.target.value);
            setSeen(parsed);
            onValue(parsed);
          }}
        />
        {suffix ? <span className="field__suffix" aria-hidden="true">{suffix}</span> : null}
      </div>
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onValue,
  emptyLabel,
}: {
  label: string;
  value: T | null | undefined;
  options: { value: T; label: string }[];
  onValue: (v: T | null) => void;
  emptyLabel?: string;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__box field__box--select">
        <select id={id} value={value ?? ""} onChange={(e) => onValue(e.target.value === "" ? null : (e.target.value as T))}>
          {emptyLabel !== undefined ? <option value="">{emptyLabel}</option> : null}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function TextField({ label, value, onValue }: { label: string; value: string; onValue: (v: string) => void }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__box">
        <input id={id} type="text" autoComplete="off" maxLength={60} value={value} onChange={(e) => onValue(e.target.value)} />
      </div>
    </div>
  );
}

/** − count + control. The buttons carry the full action as their accessible name. */
export function Stepper({
  count,
  max,
  onCount,
  addLabel,
  lessLabel,
}: {
  count: number;
  max: number;
  onCount: (n: number) => void;
  addLabel: string;
  lessLabel: string;
}) {
  return (
    <div className="stepper">
      <button type="button" className="stepper__btn" aria-label={lessLabel} disabled={count <= 0} onClick={() => onCount(count - 1)}>
        <Icon name="minus" />
      </button>
      <output className="stepper__count" aria-live="polite">
        {count}
      </output>
      <button type="button" className="stepper__btn" aria-label={addLabel} disabled={count >= max} onClick={() => onCount(count + 1)}>
        <Icon name="plus" />
      </button>
    </div>
  );
}
