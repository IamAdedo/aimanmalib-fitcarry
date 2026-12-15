import Link from "next/link";
import type { Locale } from "@/config/site";
import type { Sample } from "@/check/samples";
import { Icon } from "@/components/Icon";
import { formatNaira } from "@/i18n/display";
import { isPlainClick } from "@/check/plain-click";

type T = (key: string, params?: Record<string, string | number>) => string;

const VERDICT_TONE = { looks_right: "pass", check_before_you_pay: "warn", dont_pay_yet: "fail" } as const;

/**
 * "Try a made-up quote": one link per sample in data/samples. Each opens /check straight on its result. Already on /check,
 * `inPlace` changes the address with the History API instead, so the sample opens without a server round trip. Clicks
 * with a modifier key (new tab, new window) are left to the browser.
 */
export function SampleChoices({
  samples,
  locale,
  t,
  headingLevel = 2,
  inPlace = false,
}: {
  samples: Sample[];
  locale: Locale;
  t: T;
  headingLevel?: 2 | 3;
  inPlace?: boolean;
}) {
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
            <Link
              className="sample"
              href={`/check?sample=${encodeURIComponent(s.id)}`}
              data-sample={s.id}
              // /check is rendered per request, so a prefetch is fetched again on the tap; three of them only queue in
              // front of the tap on a slow line (measured: about 6 s from the landing page on the live site).
              prefetch={false}
              onClick={
                inPlace
                  ? (e) => {
                      if (!isPlainClick(e)) return;
                      e.preventDefault();
                      window.history.pushState(null, "", e.currentTarget.getAttribute("href"));
                    }
                  : undefined
              }
            >
              <span className="sample__text">
                <span className="sample__title">{t(`samples.${s.id}.title`)}</span>
                <span className="sample__meta">
                  {s.quoteTotal ? <span className="sample__total">{formatNaira(locale, s.quoteTotal)}</span> : null}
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
