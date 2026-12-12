"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { runCheck } from "@/engine";
import type { Locale } from "@/config/site";
import type { Catalog } from "@/check/catalog";
import { emptyDraft, isBlankItem, readyForResult, toEngineInput, type Draft } from "@/check/draft";
import { readDraft, writeDraft } from "@/check/storage";
import { sampleDraft } from "@/check/samples";
import { unconfirmed } from "@/check/from-reading";
import { formatMessage } from "@/i18n/format";
import { Icon } from "@/components/Icon";
import { HomeStep } from "./HomeStep";
import { ItemsStep } from "./ItemsStep";
import { ResultView } from "./ResultView";
import { AskPanel } from "./AskPanel";

const STEPS = ["items", "home", "result"] as const;
type Step = (typeof STEPS)[number];

function asStep(value: string | null): Step {
  return (STEPS as readonly string[]).includes(value ?? "") ? (value as Step) : "items";
}

export function CheckFlow({ catalog, locale, readerOn = false }: { catalog: Catalog; locale: Locale; readerOn?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = asStep(params.get("step"));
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
  const sampleParam = params.get("sample");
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
    router.replace(`${pathname}?step=${sample ? "result" : "items"}`);
    window.scrollTo({ top: 0 });
  }, [sampleParam, catalog.samples, router, pathname]);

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
    router.push(`${pathname}?step=items`);
    window.scrollTo({ top: 0 });
  }, [catalog, router, pathname]);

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
    if (held) router.replace(`${pathname}?step=items`);
  }, [held, router, pathname]);

  const go = useCallback(
    (s: Step) => {
      router.push(`${pathname}?step=${s}`);
      window.scrollTo({ top: 0 });
    },
    [router, pathname],
  );

  const result = useMemo(() => (step === "result" && ready ? runCheck(toEngineInput(draft, catalog)) : null), [step, ready, draft, catalog]);
  const city = catalog.cities.find((c) => c.id === draft.cityId) ?? catalog.cities[0];
  const monthNames = useMemo(() => {
    const f = new Intl.DateTimeFormat(locale === "ms" ? "ms-MY" : "en-NG", { month: "long", timeZone: "UTC" });
    return Array.from({ length: 12 }, (_, m) => f.format(new Date(Date.UTC(2026, m, 15))));
  }, [locale]);

  const stepIndex = STEPS.indexOf(step);
  const resultLead = city
    ? t("check.result.lead", { loads: draft.loads.reduce((s, l) => s + l.qty, 0), city: city.name, nightHours: draft.nightHours })
    : "";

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
            lead={draft.sampleId ? t("samples.resultLead", { lead: resultLead }) : resultLead}
            sources={{
              sun: t("how.sourceSun", { city: city.name }),
              appliances: t("how.sourceAppliances"),
              petrol: t("how.sourcePetrol", { publisher: catalog.petrol.publisher, period: catalog.petrol.period }),
              rules: t("how.sourceRules"),
            }}
          />
          {readerOn ? <AskPanel draft={draft} catalog={catalog} t={t} update={update} /> : null}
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
