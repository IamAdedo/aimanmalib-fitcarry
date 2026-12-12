"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { runCheck } from "@/engine";
import type { Locale } from "@/config/site";
import type { Catalog } from "@/check/catalog";
import { emptyDraft, isBlankItem, readyForResult, toEngineInput, type Draft } from "@/check/draft";
import { readDraft, writeDraft } from "@/check/storage";
import { formatMessage } from "@/i18n/format";
import { Icon } from "@/components/Icon";
import { HomeStep } from "./HomeStep";
import { ItemsStep } from "./ItemsStep";
import { ResultView } from "./ResultView";

const STEPS = ["items", "home", "result"] as const;
type Step = (typeof STEPS)[number];

function asStep(value: string | null): Step {
  return (STEPS as readonly string[]).includes(value ?? "") ? (value as Step) : "items";
}

export function CheckFlow({ catalog, locale }: { catalog: Catalog; locale: Locale }) {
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

  const update = useCallback((fn: (d: Draft) => Draft) => {
    setDraft((d) => {
      const next = fn(d);
      writeDraft(next);
      return next;
    });
  }, []);

  // The result needs a quote line and an appliance; otherwise show the step that is missing.
  const ready = readyForResult(draft);
  const hasItems = draft.items.some((i) => !isBlankItem(i));
  const step: Step = requested === "result" && loaded && !ready ? (hasItems ? "home" : "items") : requested;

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

      {step === "items" && requested === "result" ? <p className="hint hint--alert" role="status">{t("check.items.empty")}</p> : null}
      {step === "items" ? (
        <ItemsStep draft={draft} catalog={catalog} t={t} update={update} onNext={() => go("home")} key={loaded ? "loaded" : "fresh"} />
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
            lead={t("check.result.lead", { loads: draft.loads.reduce((s, l) => s + l.qty, 0), city: city.name, nightHours: draft.nightHours })}
            sources={{
              sun: t("how.sourceSun", { city: city.name }),
              appliances: t("how.sourceAppliances"),
              petrol: t("how.sourcePetrol", { publisher: catalog.petrol.publisher, period: catalog.petrol.period }),
              rules: t("how.sourceRules"),
            }}
          />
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
