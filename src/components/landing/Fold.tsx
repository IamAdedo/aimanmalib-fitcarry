import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";

/** A part of the sheet that starts folded (ADR 0061): the heading stays on the page as the disclosure's own label, so the
 *  part is still seen, read by screen readers and reached by Tab; the plus turns into a cross when it opens. The header
 *  anchors open it too (FoldOpener). */
export function Fold({ titleId, title, children }: { titleId: string; title: string; children: ReactNode }) {
  return (
    <details className="fold">
      <summary className="fold__summary">
        <h2 className="chapter__title" id={titleId}>{title}</h2>
        <Icon name="plus" className="fold__icon" />
      </summary>
      <div className="fold__body">{children}</div>
    </details>
  );
}
