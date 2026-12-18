import { offlineSettings } from "@/offline/settings";
import { workerSource } from "@/offline/worker";

export const dynamic = "force-dynamic";

/** The service worker (ADR 0065). no-store, so a phone picks up a new deploy's worker at once. */
export function GET() {
  return new Response(workerSource(offlineSettings()), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" },
  });
}
