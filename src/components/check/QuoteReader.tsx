"use client";

import { useId, useRef, useState } from "react";
import type { Reading } from "@/ai/reading";
import { acceptTypes, readQuoteFrom, readerLimits, type ReadProblem } from "@/check/reader-client";
import { Icon } from "@/components/Icon";
import { readOurs, type TryOurs } from "@/check/try-ours";
import type { Locale } from "@/config/site";

type T = (key: string, params?: Record<string, string | number>) => string;

type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "done"; count: number; low: number; notes: string[]; ours: boolean; saved: boolean }
  | { kind: "error"; problem: ReadProblem };

/** Result of turning a reading into form lines: how many lines landed and how many wait for the buyer. */
export type Applied = { count: number; low: number; notes: string[] } | null;

/**
 * "Read my quote": a photo, a PDF or pasted text goes to /api/extract once; the lines it returns fill the form below for the
 * buyer to check. Any failure says what happened and offers the hand-entry form. Nothing is kept in the browser except the
 * read lines in the tab's form.
 */
export function QuoteReader({
  t,
  apply,
  onManual,
  ours = null,
  locale = "en",
  live = true,
}: {
  t: T;
  apply: (reading: Reading) => Applied;
  onManual: () => void;
  /** "No quote to hand? Try ours": our made-up quote photo, read live, or its saved reading when the reader is off. */
  ours?: TryOurs | null;
  locale?: Locale;
  /** False when the reader is switched off: only "Try ours" shows, and it answers from the saved reading without a call. */
  live?: boolean;
}) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [pasteOpen, setPasteOpen] = useState(false);
  const [text, setText] = useState("");
  const pasteRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  function show(reading: Reading, how: { ours: boolean; saved: boolean }) {
    const applied = apply(reading);
    setState(applied ? { kind: "done", ...applied, ...how } : { kind: "error", problem: "unreadable" });
    if (applied) setPasteOpen(false);
  }

  async function send(input: File | string) {
    setState({ kind: "busy" });
    const outcome = await readQuoteFrom(input);
    if (!outcome.ok) setState({ kind: "error", problem: outcome.problem });
    else show(outcome.reading, { ours: false, saved: false });
  }

  async function tryOurs(photo: TryOurs) {
    setState({ kind: "busy" });
    const outcome = await readOurs(photo, undefined, undefined, live);
    if (!outcome.ok) setState({ kind: "error", problem: outcome.problem });
    else show(outcome.reading, { ours: true, saved: outcome.saved });
  }

  function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void send(file);
  }

  const busy = state.kind === "busy";

  return (
    <section
      className={live ? "reader" : "reader reader--ours-only"}
      aria-labelledby={live ? `${id}-title` : undefined}
      aria-label={live ? undefined : t("check.reader.ours")}
      aria-busy={busy}
    >
      {live ? (
        <>
          <h2 id={`${id}-title`} className="reader__title">
            {t("check.reader.title")}
          </h2>
          <p className="reader__lead">{t("check.reader.lead")}</p>

          <div className="reader__ways">
            <label className={busy ? "btn btn--ghost reader__way is-off" : "btn btn--ghost reader__way"}>
              <input className="sr-only" type="file" accept="image/*" capture="environment" disabled={busy} onChange={onFile} data-reader="photo" />
              <Icon name="camera" />
              {t("check.reader.photo")}
            </label>
            <label className={busy ? "btn btn--ghost reader__way is-off" : "btn btn--ghost reader__way"}>
              <input className="sr-only" type="file" accept={acceptTypes} disabled={busy} onChange={onFile} data-reader="file" />
              <Icon name="upload" />
              {t("check.reader.upload")}
            </label>
            <button
              type="button"
              className="btn btn--ghost reader__way"
              aria-expanded={pasteOpen}
              aria-controls={`${id}-paste`}
              disabled={busy}
              onClick={() => {
                setPasteOpen((o) => !o);
                requestAnimationFrame(() => pasteRef.current?.focus());
              }}
            >
              <Icon name="paste" />
              {t("check.reader.paste")}
            </button>
          </div>
          <p className="reader__fine">{t("check.reader.fine", readerLimits)}</p>
        </>
      ) : null}
      {ours ? (
        <button type="button" className="reader__ours" disabled={busy} onClick={() => void tryOurs(ours)} data-reader="ours">
          {/* eslint-disable-next-line @next/next/no-img-element -- a 4 KB WebP; next/image adds nothing here */}
          <img src={ours.thumb} alt="" />
          <span>{t("check.reader.ours")}</span>
        </button>
      ) : null}

      {pasteOpen ? (
        <div className="reader__paste" id={`${id}-paste`}>
          <label htmlFor={`${id}-text`}>{t("check.reader.pasteLabel")}</label>
          <textarea
            id={`${id}-text`}
            ref={pasteRef}
            rows={6}
            maxLength={readerLimits.maxChars}
            value={text}
            disabled={busy}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="button" className="btn btn--ghost" disabled={busy || text.trim() === ""} onClick={() => void send(text)}>
            {t("check.reader.pasteSend")}
          </button>
        </div>
      ) : null}

      <div className="reader__status" role="status" aria-live="polite">
        {state.kind === "busy" ? (
          <p className="reader__busy">
            <span className="reader__spin" aria-hidden="true" />
            {t("check.reader.busy")}
          </p>
        ) : null}
        {state.kind === "done" ? (
          <div className={state.ours && ours ? "reader__done reader__done--ours" : "reader__done"}>
            {state.ours && ours ? (
              <figure className="reader__photo">
                {/* eslint-disable-next-line @next/next/no-img-element -- the photo just sent, already in the browser cache */}
                <img src={ours.photo} alt={t("check.reader.oursAlt")} />
                <figcaption>{t("check.reader.oursCaption")}</figcaption>
              </figure>
            ) : null}
            <p>
              <Icon name="pass" />
              <span>
                {t(state.ours ? "check.reader.oursDone" : "check.reader.done", { count: state.count })}
                {state.low > 0 ? ` ${t("check.reader.doneLow", { count: state.low })}` : ""}
              </span>
            </p>
            {state.saved && ours?.savedOn ? <p className="reader__saved">{t("check.reader.oursSaved", { date: dayOf(ours.savedOn, locale) })}</p> : null}
            {state.notes.length > 0 ? (
              <>
                <p className="reader__notes-title">{t("check.reader.notes")}</p>
                <ul className="reader__notes">
                  {state.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ) : null}
        {state.kind === "error" ? (
          <div className="reader__error">
            <p>
              <Icon name="warn" />
              <span>{t(`check.reader.error.${state.problem}`, readerLimits)}</span>
            </p>
            <button type="button" className="btn btn--ghost" onClick={onManual}>
              {t("check.reader.manual")}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** A YYYY-MM-DD day in the buyer's language ("13 December 2026"); English when the browser has no names for it. */
function dayOf(day: string, locale: Locale): string {
  const date = new Date(`${day}T12:00:00Z`);
  const options = { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" } as const;
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return new Intl.DateTimeFormat("en", options).format(date);
  }
}
