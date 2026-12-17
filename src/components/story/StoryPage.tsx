import type { ReactNode } from "react";
import { SheetBar } from "@/components/SheetBar";
import { SiteFooter } from "@/components/SiteFooter";
import type { Locale } from "@/config/site";
import type { T } from "./types";

/** The frame of the two reading pages: the title on the night sky, then the paper sheet. */
export function StoryPage({ locale, t, path, title, lead, art, children }: {
  locale: Locale;
  t: T;
  path: string;
  title: string;
  lead: string;
  art: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="sheet story">
      <SheetBar name={t("brand.name")} homeLabel={t("brand.home")} locale={locale} path={path} />
      <main>
        <section className="story__top">
          <div className="story__words">
            <h1 className="story__title">{title}</h1>
            <p className="story__lead">{lead}</p>
          </div>
          {art}
        </section>
        <div className="sheet__paper story__paper">{children}</div>
      </main>
      <SiteFooter locale={locale} path={path} className="sheet__foot" />
    </div>
  );
}

/** One ruled part of the sheet: heading on the left from tablet width, the content beside it. */
export function StoryPart({ id, title, lead, wide = false, children }: { id: string; title: string; lead?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`part${wide ? " part--wide" : ""}`} id={id} aria-labelledby={`${id}-title`}>
      <div className="part__head">
        <h2 className="part__title" id={`${id}-title`}>{title}</h2>
        {lead ? <p className="part__lead">{lead}</p> : null}
      </div>
      <div className="part__body">{children}</div>
    </section>
  );
}

/** Short titled paragraphs, ruled like the lines of a quote. */
export function Terms({ rows }: { rows: { id: string; title: string; text: string }[] }) {
  return (
    <dl className="terms">
      {rows.map((r) => (
        <div className="terms__row" key={r.id}>
          <dt>{r.title}</dt>
          <dd>{r.text}</dd>
        </div>
      ))}
    </dl>
  );
}
