"use client";

import { useCallback, useEffect, useMemo, useState, startTransition, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { runCheck } from "@/engine";
import type { Locale } from "@/config/site";
import type { Catalog } from "@/check/catalog";
import type { TryOurs } from "@/check/try-ours";
import { emptyDraft, isBlankItem, readyForResult, toEngineInput, type Draft } from "@/check/draft";
import {
  addQuote,
  atSampleHome,
  compareConfig,
  compareSides,
  compareStart,
  dropQuote,
  openQuote,
  type CompareSet,
  type Working,
} from "@/check/compare";
import { readCompareSet, readDraft, writeCompareSet, writeDraft } from "@/check/storage";
import { sampleDraft } from "@/check/samples";
import { requestedView, stepHref, type Step, type View } from "@/check/steps";
import { unconfirmed } from "@/check/from-reading";
import { cityOf, monthNamesFor, resultLead, resultSources } from "@/check/result-context";
import { formatMessage } from "@/i18n/format";
import { Icon } from "@/components/Icon";
import { HomeStep } from "./HomeStep";
import { ItemsStep } from "./ItemsStep";
import { ResultView } from "./ResultView";
import { CompareBlock, QuoteStrip } from "./CompareParts";
import { CompareView } from "./CompareView";
import { AskPanel } from "./AskPanel";
import { ShareBlock } from "./ShareBlock";
import { StepRail } from "./StepRail";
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
  const compareParam = params.get("compare");
  const toCompare = useMemo(() => compareStart(compareParam, catalog), [compareParam, catalog]);
  const requested = requestedView(params.get("step"), sampleParam, sampleIds, compareParam === null ? null : toCompare !== null);
  // Null while there is one quote; with more, the form holds one of them and this holds the rest.
  const [set, setSet] = useState<CompareSet | null>(null);
  // A `?sample=<id>` address starts from that sample, so the server already sends its result (ADR 0046); the effect
  // below still loads it again in the browser and rewrites the address. Any other address starts from an empty form.
  const [draft, setDraft] = useState<Draft>(() => {
    const sample = sampleParam === null ? undefined : catalog.samples.find((s) => s.id === sampleParam);
    return sample ? sampleDraft(sample) : emptyDraft(catalog);
  });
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
    setSet(readCompareSet());
    setLoaded(true);
  }, []);

  const work = useCallback((next: Working) => {
    writeDraft(next.draft);
    writeCompareSet(next.set);
    setDraft(next.draft);
    setSet(next.set);
  }, []);

  // "Try a made-up quote" links to /check?sample=<id>: fill the form with that sample and open its result.
  useEffect(() => {
    if (sampleParam === null) return;
    const sample = catalog.samples.find((s) => s.id === sampleParam);
    if (sample) {
      // Loading the chosen sample is a response to the URL, which only the browser sees.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      work({ draft: sampleDraft(sample), set: null });
    }
    window.scrollTo({ top: 0 });
    return moveSoon(stepHref(pathname, sample ? "result" : "items"));
  }, [sampleParam, catalog.samples, pathname, work]);

  // "Compare two made-up quotes" links to /check?compare=<id>,<id>; a real pair to /check?compare=<pair id> (ADR 0059).
  useEffect(() => {
    if (compareParam === null) return;
    const next = toCompare;
    // As above: the URL asked for these quotes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (next) work(next);
    window.scrollTo({ top: 0 });
    return moveSoon(stepHref(pathname, next ? "compare" : "items"));
  }, [compareParam, toCompare, pathname, work]);

  // Any edit makes the quote the buyer's own, so the made-up note goes away.
  const update = useCallback((fn: (d: Draft) => Draft) => {
    setDraft((d) => {
      const { sampleId: _dropped, realId: _real, ...next } = fn(d);
      void _dropped;
      void _real;
      writeDraft(next);
      return next;
    });
  }, []);

  const startOwn = useCallback(() => {
    work({ draft: emptyDraft(catalog), set: null });
    moveTo(stepHref(pathname, "items"), "push");
    window.scrollTo({ top: 0 });
  }, [catalog, pathname, work]);

  // The result needs a quote line and an appliance; otherwise show the step that is missing.
  const ready = readyForResult(draft);
  const hasItems = draft.items.some((i) => !isBlankItem(i));
  // Lines the reader was unsure about hold the buyer on step 1 until each is confirmed, fixed or removed,
  // whichever step the URL asks for (back/forward, reload, a typed ?step=result): the engine never sees them.
  const waiting = loaded && unconfirmed(draft.items).length > 0;
  const sides = useMemo(
    () => (requested === "compare" && set && !waiting && ready ? compareSides({ draft, set }, catalog) : null),
    [requested, set, waiting, ready, draft, catalog],
  );
  const asksResult = requested === "result" || requested === "compare";
  const missing: Step = hasItems ? "home" : "items";
  let step: View = requested;
  if (waiting) step = "items";
  else if (asksResult && loaded && !ready) step = missing;
  // An old address can ask for a comparison of one quote: its own result answers it.
  else if (requested === "compare" && loaded && !sides && compareParam === null) step = "result";
  const held = waiting && requested !== "items";
  // Point the address at step 1 too, so confirming the last line does not jump to the step the URL asked for.
  useEffect(() => {
    if (held) return moveSoon(stepHref(pathname, "items"));
  }, [held, pathname]);

  const go = useCallback(
    (s: View) => {
      moveTo(stepHref(pathname, s), "push");
      window.scrollTo({ top: 0 });
    },
    [pathname],
  );

  const result = useMemo(() => (step === "result" && ready ? runCheck(toEngineInput(draft, catalog)) : null), [step, ready, draft, catalog]);
  const city = cityOf(catalog, draft);
  const monthNames = useMemo(() => monthNamesFor(locale), [locale]);
  const listen = useMemo(() => {
    const sample = catalog.samples.find((s) => s.id === draft.sampleId);
    // The clip reads out the sample's own home, so it is left out when the quote is being held against another one.
    return sample && atSampleHome(draft, sample) ? listenProps(t, locale, sample.id) : null;
  }, [draft, catalog.samples, t, locale]);
  const count = set?.quotes.length ?? 1;
  // Next.js applies an address change in a transition; putting the quotes in the same one keeps the old step from
  // showing the new quote for a moment ("Add at least one line…" flashed on an untouched form).
  const change = (next: Working, to: View) =>
    startTransition(() => {
      work(next);
      go(to);
    });
  const add = (lines: Draft, to: View) => change(addQuote({ draft, set }, lines), to);
  const drop = (index: number) => {
    const next = dropQuote({ draft, set }, index);
    change(next, next.set ? "compare" : "result");
  };
  const strip = (children: ReactNode) => (set ? <QuoteStrip n={set.active + 1} count={count} t={t}>{children}</QuoteStrip> : null);
  const backToCompare = (
    <button type="button" className="btn btn--ghost" onClick={() => go("compare")}>
      <Icon name="back" />
      {t("compare.back")}
    </button>
  );
  return (
    <div className="flow" data-step={step} data-ready={loaded ? "yes" : "no"}>
      {step === "compare" ? null : <StepRail step={step} t={t} go={go} />}

      {step === "items"
        ? strip(
            <button type="button" className="btn btn--ghost" onClick={() => drop(set?.active ?? 0)}>
              {t("compare.drop")}
            </button>,
          )
        : null}
      {step === "items" && asksResult && !waiting ? <p className="hint hint--alert" role="status">{t("check.items.empty")}</p> : null}
      {step === "items" ? (
        <ItemsStep
          draft={draft}
          catalog={catalog}
          locale={locale}
          t={t}
          update={update}
          onNext={() => go(set ? "compare" : "home")}
          nextLabel={t(set ? "compare.next" : "check.items.next")}
          samples={set ? [] : catalog.samples}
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
            onNext={() => go(set ? "compare" : "result")}
            nextLabel={t(set ? "compare.next" : "check.home.next")}
            key={loaded ? "loaded" : "fresh"}
          />
          {asksResult && !ready ? <p className="hint hint--alert" role="status">{t("check.home.empty")}</p> : null}
        </>
      ) : null}
      {step === "result" && result && city ? (
        <>
          {strip(backToCompare)}
          <ResultView
            locale={locale}
            result={result}
            t={t}
            monthNames={monthNames}
            lead={resultLead(t, draft, city)}
            sources={resultSources(t, catalog, city, locale)}
          />
          {listen ? <ListenClip {...listen} /> : null}
          {!set && compareConfig.max > 1 ? (
            <CompareBlock
              t={t}
              onAdd={() => add(emptyDraft(catalog), "items")}
              samples={draft.sampleId ? catalog.samples.filter((s) => s.id !== draft.sampleId) : []}
              onSample={(s) => add(sampleDraft(s), "compare")}
            />
          ) : null}
          {readerOn ? <AskPanel draft={draft} catalog={catalog} t={t} update={update} /> : null}
          <ShareBlock draft={draft} locale={locale} verdict={t(`verdict.${result.verdict}`)} t={t} />
          {draft.sampleId && !set ? (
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
            {set ? backToCompare : null}
          </div>
        </>
      ) : null}
      {step === "compare" && sides && city ? (
        <>
          <CompareView
            sides={sides}
            lead={t("compare.lead", { count, loads: draft.loads.reduce((s, l) => s + l.qty, 0), city: city.name, nightHours: draft.nightHours })}
            locale={locale}
            t={t}
            onOpen={(i) => change(openQuote({ draft, set }, i), "result")}
            onDrop={drop}
          />
          <div className="step__actions step__actions--split">
            {count < compareConfig.max ? (
              <button type="button" className="btn btn--ghost" onClick={() => add(emptyDraft(catalog), "items")}>
                <Icon name="plus" />
                {t("compare.block.add")}
              </button>
            ) : null}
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
