"use client";

import { useEffect } from "react";

/** Registers the service worker (ADR 0065) after the page has loaded, in production builds only: `next dev` rebuilds
 *  its files on every change and a kept copy would hide the change. */
export function OfflineReady({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled || process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Without the worker the site works as before, online only.
    });
  }, [enabled]);
  return null;
}
