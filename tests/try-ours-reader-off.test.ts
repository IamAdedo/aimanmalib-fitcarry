// "Try ours" with the quote reader switched off (config/limits.json aiEnabled false, or no key): the README judge path
// starts at this button, so it must still be on step 1, alone in its panel, and answer from the saved reading without
// fetching the photo or calling /api/extract.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ItemsStep } from "@/components/check/ItemsStep";
import { loadCatalog, loadTryOurs } from "@/check/load-catalog";
import { emptyDraft } from "@/check/draft";
import { linesFromReading } from "@/check/from-reading";
import { readOurs } from "@/check/try-ours";
import type { ReadOutcome } from "@/check/reader-client";

const catalog = loadCatalog();
const t = (key: string) => key;

function step(readerOn: boolean, withOurs: boolean): string {
  return renderToStaticMarkup(
    createElement(ItemsStep, {
      draft: emptyDraft(catalog),
      catalog,
      locale: "en",
      t,
      update: () => {},
      onNext: () => {}, nextLabel: "next",
      readerOn,
      tryOurs: withOurs ? loadTryOurs() : null,
    }),
  );
}

describe("step 1 with the reader switched off", () => {
  it("still offers Try ours, without the three ways to send a quote", () => {
    const html = step(false, true);
    expect(html).toContain('data-reader="ours"');
    expect(html).toContain("reader--ours-only");
    expect(html).not.toContain('data-reader="photo"');
    expect(html).not.toContain('data-reader="file"');
    expect(html).not.toContain("check.reader.title");
  });

  it("shows no reader panel when Try ours is switched off too", () => {
    expect(step(false, false)).not.toContain('class="reader');
  });

  it("with the reader on, the full panel and Try ours both show", () => {
    const html = step(true, true);
    expect(html).toContain('data-reader="photo"');
    expect(html).toContain('data-reader="ours"');
    expect(html).not.toContain("reader--ours-only");
  });
});

describe("readOurs with the reader switched off", () => {
  it("fills the 4 saved lines and says they are saved, with nothing fetched or sent", async () => {
    const ours = loadTryOurs()!;
    const get = vi.fn() as unknown as typeof fetch;
    const read = vi.fn<(f: File) => Promise<ReadOutcome>>();
    const out = await readOurs(ours, read, get, false);
    expect(get).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
    expect(out).toMatchObject({ ok: true, saved: true, problem: "resting" });
    expect(out.ok && linesFromReading(out.reading, catalog)!.items).toHaveLength(4);
  });

  it("says the reader is resting when no saved reading exists", async () => {
    const ours = { ...loadTryOurs()!, saved: null };
    expect(await readOurs(ours, vi.fn(), vi.fn() as unknown as typeof fetch, false)).toEqual({ ok: false, problem: "resting" });
  });
});
