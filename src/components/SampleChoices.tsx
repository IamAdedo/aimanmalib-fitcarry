import type { MouseEvent } from "react";
import Link from "next/link";
import type { Locale } from "@/config/site";
import { compareConfig, samplesToCompare } from "@/check/compare";
import type { RealPair } from "@/check/pairs";
import type { Sample } from "@/check/samples";
import { Icon } from "@/components/Icon";
import { formatNaira } from "@/i18n/display";
import { isPlainClick } from "@/check/plain-click";
import { verdictTone } from "@/check/present";

type T = (key: string, params?: Record<string, string | number>) => string;

/**
 * "Try a made-up quote": one link per sample in data/samples. Each opens /check straight on its result. Already on /check,
 * `inPlace` changes the address with the History API instead, so the sample opens without a server round trip. Clicks
 * with a modifier key (new tab, new window) are left to the browser. Under the list, each real pair (ADR 0059) and the
 * made-up pair open Compare.
 */
export function SampleChoices({
  samples,
  pairs = [],
  locale,
  t,
  headingLevel = 2,
  inPlace = false,
}: {
  samples: Sample[];
  pairs?: RealPair[];
  locale: Locale;
  t: T;
  headingLevel?: 2 | 3;
  inPlace?: boolean;
}) {
  if (samples.length === 0) return null;
  const pair = samplesToCompare(compareConfig.samples.join(","), samples).map((s) => s.id);
  // Already on /check, change the address in place; a click with a modifier key stays the browser's.
  const onClick = inPlace
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        window.history.pushState(null, "", e.currentTarget.getAttribute("href"));
      }
    : undefined;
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
              onClick={onClick}
            >
              <span className="sample__text">
                <span className="sample__title">{t(`samples.${s.id}.title`)}</span>
                <span className="sample__meta">
                  {s.quoteTotal ? <span className="sample__total">{formatNaira(locale, s.quoteTotal)}</span> : null}
                  <span className={`sample__verdict sample__verdict--${verdictTone[s.verdict]}`}>
                    <Icon name={verdictTone[s.verdict]} />
                    {t(`verdict.${s.verdict}`)}
                  </span>
                </span>
              </span>
              <Icon name="next" className="sample__go" />
            </Link>
          </li>
        ))}
      </ul>
      {pairs.map((p) => (
        <Link key={p.id} className="samples__compare" href={`/check?compare=${encodeURIComponent(p.id)}`} prefetch={false} onClick={onClick}>
          {t("compare.realLink")}
        </Link>
      ))}
      {pair.length > 0 ? (
        <Link className="samples__compare" href={`/check?compare=${pair.join(",")}`} prefetch={false} onClick={onClick}>
          {t("compare.samplesLink")}
        </Link>
      ) : null}
    </section>
  );
}
