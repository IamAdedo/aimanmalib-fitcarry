"use client";

import { useCallback, useMemo } from "react";
import { runCheck } from "@/engine";
import type { Locale } from "@/config/site";
import type { Catalog } from "@/check/catalog";
import { toEngineInput, type Draft } from "@/check/draft";
import { cityOf, monthNamesFor, resultLead, resultSources } from "@/check/result-context";
import { formatMessage } from "@/i18n/format";
import { ResultView } from "@/components/check/ResultView";

/** The read-only result behind a share link: the same engine and the same result view as the check flow. */
export function SharedResult({ draft, catalog, locale }: { draft: Draft; catalog: Catalog; locale: Locale }) {
  const t = useCallback((key: string, p?: Record<string, string | number>) => formatMessage(locale, key, p), [locale]);
  const result = useMemo(() => runCheck(toEngineInput(draft, catalog)), [draft, catalog]);
  const monthNames = useMemo(() => monthNamesFor(locale), [locale]);
  const city = cityOf(catalog, draft);
  if (!city) return null;
  return (
    <ResultView
      locale={locale}
      result={result}
      t={t}
      monthNames={monthNames}
      lead={resultLead(t, draft, city)}
      sources={resultSources(t, catalog, city, locale)}
    />
  );
}
