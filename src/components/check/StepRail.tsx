import { STEPS, type Step } from "@/check/steps";

/** The three numbered steps; the finished ones are buttons back. */
export function StepRail({ step, t, go }: { step: Step; t: (key: string) => string; go: (s: Step) => void }) {
  const stepIndex = STEPS.indexOf(step);
  return (
    <nav className="steps" aria-label={t("check.steps.label")}>
      <ol>
        {STEPS.map((s, i) => (
          <li key={s} className={i < stepIndex ? "steps__item steps__item--done" : i === stepIndex ? "steps__item steps__item--now" : "steps__item"}>
            {i < stepIndex ? (
              <button type="button" onClick={() => go(s)}>
                <span className="steps__num">{i + 1}</span>
                {t(`check.steps.${s}`)}
              </button>
            ) : (
              <span aria-current={i === stepIndex ? "step" : undefined}>
                <span className="steps__num">{i + 1}</span>
                {t(`check.steps.${s}`)}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
