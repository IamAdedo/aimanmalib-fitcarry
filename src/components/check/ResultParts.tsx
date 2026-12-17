"use client";

// The parts of the result page: a check card, the fix, the installer questions and a folded row (ADR 0056).
import { useState, type ReactNode } from "react";
import type { EngineResult } from "@/engine";
import { fixLines, type CardView } from "@/check/present";
import { Icon } from "@/components/Icon";

export type T = (key: string, params?: Record<string, string | number>) => string;

export function Card({ card, t, sources }: { card: CardView; t: T; sources: string[] }) {
  return (
    <article className={`card card--${card.tone}`} aria-labelledby={`card-${card.id}`}>
      <header className="card__head">
        <h3 id={`card-${card.id}`} className="card__title">{t(`card.${card.id}`)}</h3>
        <span className={`badge badge--${card.tone}`}>
          <Icon name={card.tone} />
          {t(`status.${card.status}`)}
        </span>
      </header>
      <p className="card__text">{card.text}</p>
      {card.notes.map((n) => (
        <p className="card__note" key={n.check}>{n.text}</p>
      ))}
      <details className="card__how">
        <summary>{t("how.title")}</summary>
        <p>{t(`how.${card.id}`)}</p>
        {sources.map((s) => (
          <p className="card__source" key={s}>{s}</p>
        ))}
      </details>
    </article>
  );
}

export function FixBlock({ result, t, format }: { result: EngineResult; t: T; format: (n: number) => string }) {
  const lines = fixLines(result, t, format);
  return (
    <section className="block" aria-labelledby="fix-title">
      <h2 id="fix-title" className="block__title">{t("fix.title")}</h2>
      {lines.length ? (
        <ul className="fix">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : (
        <p>{t("fix.none")}</p>
      )}
    </section>
  );
}

export function Questions({ questions, t }: { questions: string[]; t: T }) {
  const [copied, setCopied] = useState(false);
  const text = [t("questionsBlock.intro"), ...questions.map((q, i) => `${i + 1}. ${q}`)].join("\n");
  return (
    <section className="block" aria-labelledby="questions-title">
      <h2 id="questions-title" className="block__title">{t("questionsBlock.title")}</h2>
      {questions.length ? (
        <>
          <ol className="questions">
            {questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
          <div className="block__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false));
              }}
            >
              <Icon name="copy" />
              {copied ? t("questionsBlock.copied") : t("questionsBlock.copy")}
            </button>
            <a className="btn btn--ghost" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
              <Icon name="chat" />
              {t("questionsBlock.whatsapp")}
            </a>
          </div>
        </>
      ) : (
        <p>{t("questionsBlock.none")}</p>
      )}
    </section>
  );
}

/**
 * A folded part of the result (ADR 0056): a hairline row that names what is inside, so the closed row still says
 * something, and opens to the full part. The heading sits in the summary, so the part keeps its name in the outline.
 */
export function Fold({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section className="fold" aria-labelledby={id}>
      <details className="fold__box">
        <summary className="fold__summary">
          <span className="fold__head">
            <h2 id={id} className="fold__title">{title}</h2>
            {note ? <span className="fold__note">{note}</span> : null}
          </span>
          <Icon name="down" className="fold__icon" />
        </summary>
        <div className="fold__body">{children}</div>
      </details>
    </section>
  );
}
