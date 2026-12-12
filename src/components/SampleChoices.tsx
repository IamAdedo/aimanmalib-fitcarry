import Link from "next/link";
import type { Locale } from "@/config/site";
import type { Sample } from "@/check/samples";
import { Icon } from "@/components/Icon";

type T = (key: string, params?: Record<string, string | number>) => string;

const VERDICT_TONE = { looks_right: "pass", check_before_you_pay: "warn", dont_pay_yet: "fail" } as const;

const naira: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }),
  ms: new Intl.NumberFormat("ms-MY", { style: "currency", currency: "NGN", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }),
};

/** "Try a made-up quote": one link per sample in data/samples. Each opens /check straight on its result. */
export function SampleChoices({ samples, locale, t, headingLevel = 2 }: { samples: Sample[]; locale: Locale; t: T; headingLevel?: 2 | 3 }) {
  if (samples.length === 0) return null;
  const Heading = `h${headingLevel}` as const;
  return (
    <section className="samples" aria-labelledby="samples-title">
      <Heading id="samples-title" className="samples__title">
        {t("samples.heading")}
      </Heading>
      <p className="samples__lead">{t("samples.lead")}</p>
      <ul className="samples__list">
        {samples.map((s) => (
          <li key={s.id}>
            <Link className="sample" href={`/check?sample=${encodeURIComponent(s.id)}`} data-sample={s.id}>
              <span className="sample__text">
                <span className="sample__title">{t(`samples.${s.id}.title`)}</span>
                <span className="sample__meta">
                  {s.quoteTotal ? <span className="sample__total">{naira[locale].format(s.quoteTotal)}</span> : null}
                  <span className={`sample__verdict sample__verdict--${VERDICT_TONE[s.verdict]}`}>
                    <Icon name={VERDICT_TONE[s.verdict]} />
                    {t(`verdict.${s.verdict}`)}
                  </span>
                </span>
              </span>
              <Icon name="next" className="sample__go" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
