// "E fit carry?": the product's name is a Pidgin question, so the landing page answers it in Pidgin, in every language:
// a made-up sample's verdict band worked out by the engine (src/landing/pidgin.ts) and its recording, read aloud, then
// the same answer in each other beta language that passed the voice check (ADR 0051).
import { Icon } from "@/components/Icon";
import { ListenClip } from "@/components/ListenClip";
import type { ListenProps } from "@/audio/script";
import type { OtherVoice, PidginVerdict } from "@/landing/pidgin";
import { SunPath } from "./SunPath";

type T = (key: string, params?: Record<string, string | number>) => string;

interface Props {
  t: T;
  verdict: PidginVerdict | null;
  listen: ListenProps | null;
  others: OtherVoice[];
}

export function PidginSection({ t, verdict, listen, others }: Props) {
  if (!verdict) return null;
  return (
    <section className="chapter pidgin" id="pidgin" aria-labelledby="pidgin-title">
      <SunPath id="pidgin" />
      <h2 className="chapter__title" id="pidgin-title" lang={verdict.lang}>
        {t("landing.pidgin.title")}
      </h2>
      <p className="chapter__lead">{t("landing.pidgin.text")}</p>
      {/* On a phone the Pidgin answer and the other languages are two leaves on one rail (ADR 0061). */}
      <div className="pidgin__leaves rail" tabIndex={0} role="group" aria-labelledby="pidgin-title">
        <div className="pidgin__leaf">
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
            {listen ? <ListenClip {...listen} fold={t("listen.words")} /> : null}
          </div>
          <p className="pidgin__note">{t("landing.pidgin.note")}</p>
        </div>
        {others.length ? (
          <div className="voices">
            <h3 className="voices__title">{t("landing.pidgin.others")}</h3>
            <ul className="voices__list">
              {others.map((v) => (
                <li key={v.lang} className={`voice voice--${v.tone}`}>
                  <p className="voice__verdict" lang={v.lang}>
                    <Icon name={v.tone} className="voice__icon" />
                    {v.verdict}
                  </p>
                  <ListenClip {...v.listen} fold={t("listen.words")} />
                </li>
              ))}
            </ul>
            <p className="voices__note">{t("landing.pidgin.othersNote")}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
