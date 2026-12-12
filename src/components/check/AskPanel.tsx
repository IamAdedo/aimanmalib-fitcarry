"use client";

// Ask FitCarry under the result (PRD 5.5): three suggested questions or the buyer's own, an answer grounded in the engine,
// and "Apply this change" when the answer tried one. Shown only when AI is on (the same switch as the quote reader).
import { useRef, useState, type FormEvent } from "react";
import { askFitCarry, maxQuestionChars, type AskProblem } from "@/check/ask-client";
import { applyChange, type AskChange } from "@/check/change";
import type { Catalog } from "@/check/catalog";
import type { Draft } from "@/check/draft";
import { Icon } from "@/components/Icon";

type T = (key: string, params?: Record<string, string | number>) => string;
const CHIPS = ["ac", "battery", "panels"] as const;

type State =
  | { kind: "idle" }
  | { kind: "busy"; question: string }
  | { kind: "answer"; question: string; answer: string; change: AskChange | null; applied: boolean }
  | { kind: "error"; problem: AskProblem };

export function AskPanel({ draft, catalog, t, update }: { draft: Draft; catalog: Catalog; t: T; update: (fn: (d: Draft) => Draft) => void }) {
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const applied = useRef<HTMLParagraphElement>(null);

  async function ask(q: string) {
    if (state.kind === "busy") return;
    setState({ kind: "busy", question: q.trim() });
    const outcome = await askFitCarry(q, draft);
    setState(outcome.ok ? { kind: "answer", question: q.trim(), answer: outcome.answer, change: outcome.change, applied: false } : { kind: "error", problem: outcome.problem });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(question);
  }

  function apply() {
    if (state.kind !== "answer" || !state.change) return;
    const change = state.change;
    update((d) => applyChange(d, change, catalog));
    setState({ ...state, applied: true });
    requestAnimationFrame(() => applied.current?.focus());
  }

  const busy = state.kind === "busy";
  return (
    <section className="ask" aria-labelledby="ask-title">
      <h2 id="ask-title" className="ask__title">
        <Icon name="chat" />
        {t("ask.title")}
      </h2>
      <p className="ask__lead">{t("ask.lead")}</p>
      <div className="ask__chips">
        {CHIPS.map((id) => (
          <button key={id} type="button" className="ask__chip" data-chip={id} disabled={busy} onClick={() => { setQuestion(""); void ask(t(`ask.chips.${id}`)); }}>
            {t(`ask.chips.${id}`)}
          </button>
        ))}
      </div>
      <form className="ask__form" onSubmit={submit}>
        <label htmlFor="ask-question">{t("ask.label")}</label>
        <div className="ask__row">
          <input
            id="ask-question"
            type="text"
            value={question}
            maxLength={maxQuestionChars}
            placeholder={t("ask.placeholder")}
            onChange={(e) => setQuestion(e.target.value)}
            aria-describedby="ask-fine"
            enterKeyHint="send"
            autoComplete="off"
          />
          <button type="submit" className="btn btn--ghost ask__send" disabled={busy}>
            {t("ask.send")}
          </button>
        </div>
        <p id="ask-fine" className="ask__fine">{t("ask.fine", { max: maxQuestionChars })}</p>
      </form>
      <div className="ask__out" aria-live="polite">
        {state.kind === "busy" ? (
          <p className="ask__busy" role="status">
            <span className="ask__pulse" aria-hidden="true" />
            {t("ask.busy")}
          </p>
        ) : null}
        {state.kind === "answer" ? (
          <div className="ask__answer">
            <p className="ask__q">
              <span>{t("ask.you")}:</span> {state.question}
            </p>
            <p className="ask__a">{state.answer}</p>
            {state.change ? (
              state.applied ? (
                <p className="ask__applied" role="status" tabIndex={-1} ref={applied}>
                  <Icon name="pass" />
                  {t("ask.applied")}
                </p>
              ) : (
                <button type="button" className="btn btn--primary ask__apply" onClick={apply}>
                  {t("ask.apply")}
                </button>
              )
            ) : null}
          </div>
        ) : null}
        {state.kind === "error" ? (
          <p className="hint hint--alert" role="alert">
            {t(`ask.error.${state.problem}`, { max: maxQuestionChars })}
          </p>
        ) : null}
      </div>
    </section>
  );
}
