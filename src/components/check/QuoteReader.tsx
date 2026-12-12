"use client";

import { useId, useRef, useState } from "react";
import type { Reading } from "@/ai/reading";
import { acceptTypes, readQuoteFrom, readerLimits, type ReadProblem } from "@/check/reader-client";
import { Icon } from "@/components/Icon";

type T = (key: string, params?: Record<string, string | number>) => string;

type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "done"; count: number; low: number; notes: string[] }
  | { kind: "error"; problem: ReadProblem };

/** Result of turning a reading into form lines: how many lines landed and how many wait for the buyer. */
export type Applied = { count: number; low: number; notes: string[] } | null;

/**
 * "Read my quote": a photo, a PDF or pasted text goes to /api/extract once; the lines it returns fill the form below for the
 * buyer to check. Any failure says what happened and offers the hand-entry form. Nothing is kept in the browser except the
 * read lines in the tab's form.
 */
export function QuoteReader({ t, apply, onManual }: { t: T; apply: (reading: Reading) => Applied; onManual: () => void }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [pasteOpen, setPasteOpen] = useState(false);
  const [text, setText] = useState("");
  const pasteRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  async function send(input: File | string) {
    setState({ kind: "busy" });
    const outcome = await readQuoteFrom(input);
    if (!outcome.ok) {
      setState({ kind: "error", problem: outcome.problem });
      return;
    }
    const applied = apply(outcome.reading);
    setState(applied ? { kind: "done", ...applied } : { kind: "error", problem: "unreadable" });
    if (applied) setPasteOpen(false);
  }

  function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void send(file);
  }

  const busy = state.kind === "busy";

  return (
    <section className="reader" aria-labelledby={`${id}-title`} aria-busy={busy}>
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
          <div className="reader__done">
            <p>
              <Icon name="pass" />
              <span>
                {t("check.reader.done", { count: state.count })}
                {state.low > 0 ? ` ${t("check.reader.doneLow", { count: state.low })}` : ""}
              </span>
            </p>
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
