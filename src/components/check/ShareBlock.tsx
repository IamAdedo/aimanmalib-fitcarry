"use client";

import { useState } from "react";
import type { Draft } from "@/check/draft";
import { formatDay } from "@/i18n/display";
import type { Locale } from "@/config/site";
import { Icon } from "@/components/Icon";
import limits from "@config/limits.json";

type T = (key: string, params?: Record<string, string | number>) => string;
type Failure = "ip" | "invalid" | "network";
type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "ready"; url: string; expiresAt: string; for: Draft }
  | { kind: "failed"; reason: Failure };

/**
 * "Share with family" under the result (PRD 5.6): saves the answers once, then offers the link to copy or send on
 * WhatsApp. A link belongs to the answers it was made from; after any edit the block asks again.
 */
export function ShareBlock({ draft, verdict, locale, t }: { draft: Draft; verdict: string; locale: Locale; t: T }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const ready = state.kind === "ready" && state.for === draft ? state : null;

  async function make() {
    setState({ kind: "busy" });
    setCopied(false);
    try {
      const res = await fetch("/api/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft }) });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; path?: string; expiresAt?: string; reason?: string } | null;
      if (res.ok && body?.ok && body.path && body.expiresAt) {
        setState({ kind: "ready", url: new URL(body.path, window.location.origin).toString(), expiresAt: body.expiresAt, for: draft });
      } else {
        setState({ kind: "failed", reason: body?.reason === "ip" ? "ip" : body?.reason === "invalid" ? "invalid" : "network" });
      }
    } catch {
      setState({ kind: "failed", reason: "network" });
    }
  }

  const message = ready ? t("share.whatsappText", { verdict, url: ready.url }) : "";
  return (
    <section className="share" aria-labelledby="share-title">
      <h2 id="share-title" className="block__title">{t("share.title")}</h2>
      <p className="share__lead">{t("share.lead")}</p>
      {ready ? (
        <div className="share__ready">
          <label className="share__label" htmlFor="share-url">{t("share.linkLabel")}</label>
          <input id="share-url" className="share__url" type="text" readOnly value={ready.url} onFocus={(e) => e.currentTarget.select()} />
          <p className="share__until" role="status">{t("share.ready", { date: formatDay(locale, ready.expiresAt) })}</p>
          <div className="block__actions">
            <a className="btn btn--primary" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
              <Icon name="chat" />
              {t("share.whatsapp")}
            </a>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                void navigator.clipboard?.writeText(ready.url).then(() => setCopied(true), () => setCopied(false));
              }}
            >
              <Icon name="copy" />
              {copied ? t("share.copied") : t("share.copy")}
            </button>
          </div>
        </div>
      ) : (
        <div className="block__actions">
          <button type="button" className="btn btn--primary" onClick={() => void make()} disabled={state.kind === "busy"} aria-busy={state.kind === "busy"}>
            <Icon name="link" />
            {state.kind === "busy" ? t("share.busy") : t("share.make")}
          </button>
        </div>
      )}
      {state.kind === "failed" ? (
        <p className="hint hint--alert share__error" role="alert">{t(`share.error.${state.reason}`)}</p>
      ) : null}
      <p className="share__fine">{t("share.fine", { days: limits.retentionDays.share })}</p>
    </section>
  );
}
