// Server only. The shared check behind /s/<id>, read once per request for the page, its metadata and its card.
import { cache } from "react";
import { appDb } from "@/ai/db";
import { runCheck, type EngineResult } from "@/engine";
import { loadCatalog } from "@/check/load-catalog";
import { cityOf } from "@/check/result-context";
import { toEngineInput } from "@/check/draft";
import { loadShare, type SharedCheck } from "@/share/store";

export interface SharedView {
  shared: SharedCheck;
  result: EngineResult;
  cityName: string;
}

export const sharedView = cache((id: string): SharedView | null => {
  const shared = loadShare(appDb(), id, new Date());
  if (!shared) return null;
  const catalog = loadCatalog();
  return { shared, result: runCheck(toEngineInput(shared.draft, catalog)), cityName: cityOf(catalog, shared.draft)?.name ?? "" };
});
