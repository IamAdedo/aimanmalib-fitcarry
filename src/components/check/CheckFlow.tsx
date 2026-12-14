"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { runCheck } from "@/engine";
import type { Locale } from "@/config/site";
import type { Catalog } from "@/check/catalog";
import type { TryOurs } from "@/check/try-ours";
import { emptyDraft, isBlankItem, readyForResult, toEngineInput, type Draft } from "@/check/draft";
import { readDraft, writeDraft } from "@/check/storage";
import { sampleDraft } from "@/check/samples";
import { STEPS, requestedStep, stepHref, type Step } from "@/check/steps";
import { unconfirmed } from "@/check/from-reading";
import { cityOf, monthNamesFor, resultLead, resultSources } from "@/check/result-context";
import { formatMessage } from "@/i18n/format";
import { Icon } from "@/components/Icon";
import { HomeStep } from "./HomeStep";
import { ItemsStep } from "./ItemsStep";
import { ResultView } from "./ResultView";
import { AskPanel } from "./AskPanel";
import { ShareBlock } from "./ShareBlock";
import { ListenClip } from "@/components/ListenClip";
import { listenProps } from "@/audio/script";

// Step changes rewrite the address with the History API, which Next.js syncs with useSearchParams. router.push/replace
// would fetch the page from the server first, and on a busy server the step waited seconds for it (e2e/sample.spec.ts).
function moveTo(href: string, how: "push" | "replace") {
  if (how === "push") window.history.pushState(null, "", href);
  else window.history.replaceState(null, "", href);
}

// Next.js links the History API to its router in an effect of its own, which runs after this component's effects on the
// first render; an address written before that is not seen by useSearchParams (a live /check?sample=nope kept its
// address). Effects therefore write on the next task, and give the timer back when they are undone.
function moveSoon(href: string): () => void {
  const id = window.setTimeout(() => moveTo(href, "replace"), 0);
  return () => window.clearTimeout(id);
}

export function CheckFlow({
  catalog,
  locale,
  readerOn = false,
  tryOurs = null,
}: {
  catalog: Catalog;
  locale: Locale;
  readerOn?: boolean;
  tryOurs?: TryOurs | null;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const sampleParam = params.get("sample");
  const sampleIds = useMemo(() => catalog.samples.map((s) => s.id), [catalog.samples]);
  const requested = requestedStep(params.get("step"), sampleParam, sampleIds);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(catalog));
  const [loaded, setLoaded] = useState(false);
  const t = useCallback(
    (key: string, p?: Record<string, string | number>) => formatMessage(locale, key, p),
    [locale],
  );

  useEffect(() => {
    const saved = readDraft();
    // Restoring the tab's saved answers after hydration; the server always renders an empty form.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setDraft(saved);
    setLoaded(true);
  }, []);

  // "Try a made-up quote" links to /check?sample=<id>: fill the form with that sample and open its result.
  useEffect(() => {
    if (sampleParam === null) return;
    const sample = catalog.samples.find((s) => s.id === sampleParam);
    if (sample) {
      const next = sampleDraft(sample);
      writeDraft(next);
      // Loading the chosen sample is a response to the URL, which only the browser sees.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraft(next);
    }
    window.scrollTo({ top: 0 });
    return moveSoon(stepHref(pathname, sample ? "result" : "items"));
  }, [sampleParam, catalog.samples, pathname]);

  // Any edit makes the quote the buyer's own, so the made-up note goes away.
  const update = useCallback((fn: (d: Draft) => Draft) => {
    setDraft((d) => {
      const { sampleId: _dropped, ...next } = fn(d);
      void _dropped;
      writeDraft(next);
      return next;
    });
  }, []);

  const startOwn = useCallback(() => {
    const next = emptyDraft(catalog);
    writeDraft(next);
    setDraft(next);
    moveTo(stepHref(pathname, "items"), "push");
    window.scrollTo({ top: 0 });
  }, [catalog, pathname]);

  // The result needs a quote line and an appliance; otherwise show the step that is missing.
  const ready = readyForResult(draft);
  const hasItems = draft.items.some((i) => !isBlankItem(i));
  // Lines the reader was unsure about hold the buyer on step 1 until each is confirmed, fixed or removed,
  // whichever step the URL asks for (back/forward, reload, a typed ?step=result): the engine never sees them.
  const waiting = loaded && unconfirmed(draft.items).length > 0;
  const step: Step =
    waiting && requested !== "items" ? "items" : requested === "result" && loaded && !ready ? (hasItems ? "home" : "items") : requested;
  const held = waiting && requested !== "items";
  // Point the address at step 1 too, so confirming the last line does not jump to the step the URL asked for.
  useEffect(() => {
    if (held) return moveSoon(stepHref(pathname, "items"));
  }, [held, pathname]);

  const go = useCallback(
    (s: Step) => {
      moveTo(stepHref(pathname, s), "push");
      window.scrollTo({ top: 0 });
    },
    [pathname],
  );

  const result = useMemo(() => (step === "result" && ready ? runCheck(toEngineInput(draft, catalog)) : null), [step, ready, draft, catalog]);
  const city = cityOf(catalog, draft);
  const monthNames = useMemo(() => monthNamesFor(locale), [locale]);
  const listen = useMemo(() => (draft.sampleId ? listenProps(t, locale, draft.sampleId) : null), [draft.sampleId, t, locale]);
  const stepIndex = STEPS.indexOf(step);
  return (
    <div className="flow" data-step={step} data-ready={loaded ? "yes" : "no"}>
      <nav className="steps" aria-label={t("check.steps.label")}>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s} className={i < stepIndex ? "steps__item steps__item--done" : i === stepIndex ? "steps__item steps__item--now" : "steps__item"}>
              {i < stepIndex ? (
                <button type="button" onClick={() => go(s)}>
                  <span className="steps__num">{i + 1}</span>
                  {t(`check.steps.${s}`)}
                </button>
              ) : (
                <span aria-current={i === stepIndex ? "step" : undefined}>
                  <span className="steps__num">{i + 1}</span>
                  {t(`check.steps.${s}`)}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      {step === "items" && requested === "result" && !waiting ? <p className="hint hint--alert" role="status">{t("check.items.empty")}</p> : null}
      {step === "items" ? (
        <ItemsStep
          draft={draft}
          catalog={catalog}
          locale={locale}
          t={t}
          update={update}
          onNext={() => go("home")}
          readerOn={readerOn}
          tryOurs={tryOurs}
          held={held}
          key={loaded ? "loaded" : "fresh"}
        />
      ) : null}
      {step === "home" ? (
        <>
          <HomeStep
            draft={draft}
            catalog={catalog}
            t={t}
            update={update}
            onNext={() => go("result")}
            key={loaded ? "loaded" : "fresh"}
          />
          {requested === "result" && !ready ? <p className="hint hint--alert" role="status">{t("check.home.empty")}</p> : null}
        </>
      ) : null}
      {step === "result" && result && city ? (
        <>
          <ResultView
            locale={locale}
            result={result}
            t={t}
            monthNames={monthNames}
            lead={resultLead(t, draft, city)}
            sources={resultSources(t, catalog, city, locale)}
          />
          {listen ? <ListenClip {...listen} /> : null}
          {readerOn ? <AskPanel draft={draft} catalog={catalog} t={t} update={update} /> : null}
          <ShareBlock draft={draft} locale={locale} verdict={t(`verdict.${result.verdict}`)} t={t} />
          {draft.sampleId ? (
            <div className="sample-note" role="note">
              <p>{t("samples.notice")}</p>
              <button type="button" className="btn btn--ghost" onClick={startOwn}>
                {t("samples.startOwn")}
              </button>
            </div>
          ) : null}
          <div className="step__actions step__actions--split">
            <button type="button" className="btn btn--ghost" onClick={() => go("items")}>
              <Icon name="back" />
              {t("check.result.edit")}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => go("home")}>
              <Icon name="back" />
              {t("check.result.editHome")}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
