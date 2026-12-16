// "E fit carry?": the product's name is a Pidgin question, so the landing page answers it in Pidgin, in every language:
// a made-up sample's verdict band worked out by the engine (src/landing/pidgin.ts) and its recording, read aloud.
import { Icon } from "@/components/Icon";
import { ListenClip } from "@/components/ListenClip";
import type { ListenProps } from "@/audio/script";
import type { PidginVerdict } from "@/landing/pidgin";

type T = (key: string, params?: Record<string, string | number>) => string;

export function PidginSection({ t, verdict, listen }: { t: T; verdict: PidginVerdict | null; listen: ListenProps | null }) {
  if (!verdict) return null;
  return (
    <section className="chapter pidgin" id="pidgin" aria-labelledby="pidgin-title">
      <h2 className="chapter__title" id="pidgin-title" lang={verdict.lang}>
        {t("landing.pidgin.title")}
      </h2>
      <p className="chapter__lead">{t("landing.pidgin.text")}</p>
      <div className="pidgin__body">
        <div className={`pidgin__band pidgin__band--${verdict.tone}`} lang={verdict.lang}>
          <p className="pidgin__lead">{verdict.lead}</p>
          <p className="pidgin__verdict">
            <Icon name={verdict.tone} className="pidgin__icon" />
            {verdict.verdict}
          </p>
          {verdict.why ? (
            <p className="pidgin__why">
              <strong>{verdict.why.card}:</strong> {verdict.why.text}
            </p>
          ) : null}
        </div>
        {listen ? <ListenClip {...listen} /> : null}
      </div>
      <p className="pidgin__note">{t("landing.pidgin.note")}</p>
    </section>
  );
}
