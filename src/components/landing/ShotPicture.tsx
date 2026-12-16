export type Shot = {
  src: string;
  darkSrc?: string;
  webp?: { srcSet: string; sizes: string };
  darkWebp?: { srcSet: string; sizes: string };
  width: number;
  height: number;
};

/** A real screenshot of the live product, as a plain <img> with its real size so the page does not jump while it loads.
 *  With darkSrc, a capture of the same screen in the dark scheme shows on devices set to dark, so the picture matches the page.
 *  webp / darkWebp: smaller WebP copies in several widths (ADR 0045); browsers pick one by `sizes`, the PNG stays the fallback.
 *  Not lazy-loaded and decoded with the page: WebKit left pictures further down blank in full-page captures, and every
 *  picture is small. */
export function ShotPicture({ src, darkSrc, webp, darkWebp, width, height, alt, className, priority = false }: Shot & { alt: string; className: string; priority?: boolean }) {
  const size = { width, height };
  return (
    <picture className="shot">
      {darkSrc && darkWebp ? (
        <source type="image/webp" srcSet={darkWebp.srcSet} sizes={darkWebp.sizes} media="(prefers-color-scheme: dark)" {...size} />
      ) : null}
      {darkSrc ? <source srcSet={darkSrc} media="(prefers-color-scheme: dark)" {...size} /> : null}
      {webp ? <source type="image/webp" srcSet={webp.srcSet} sizes={webp.sizes} {...size} /> : null}
      <img className={className} src={src} {...size} alt={alt} fetchPriority={priority ? "high" : "auto"} decoding="sync" />
    </picture>
  );
}
