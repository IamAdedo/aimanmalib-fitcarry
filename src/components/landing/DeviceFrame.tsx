/** A real screenshot of the live product inside a drawn device: a phone (hero) or a browser window (What you get).
 *  The frame is CSS only; the picture is a plain <img> with its real size so the page does not jump while it loads.
 *  With darkSrc, a capture of the same screen in the dark scheme shows on devices set to dark, so the frame matches the page.
 *  webp / darkWebp: smaller WebP copies in several widths (ADR 0045); browsers pick one by `sizes`, the PNG stays the fallback.
 *  Not lazy-loaded and decoded with the page: WebKit left pictures further down blank in full-page captures, and every
 *  picture is small. */
export function DeviceFrame({
  kind,
  src,
  darkSrc,
  webp,
  darkWebp,
  width,
  height,
  alt,
  priority = false,
}: {
  kind: "phone" | "browser";
  src: string;
  darkSrc?: string;
  webp?: { srcSet: string; sizes: string };
  darkWebp?: { srcSet: string; sizes: string };
  width: number;
  height: number;
  alt: string;
  priority?: boolean;
}) {
  return (
    <div className={`device device--${kind}`}>
      {kind === "browser" ? (
        <div className="device__chrome" aria-hidden="true">
          <span className="device__dot" />
          <span className="device__dot" />
          <span className="device__dot" />
        </div>
      ) : null}
      <picture className="device__picture">
        {darkSrc && darkWebp ? (
          <source type="image/webp" srcSet={darkWebp.srcSet} sizes={darkWebp.sizes} media="(prefers-color-scheme: dark)" width={width} height={height} />
        ) : null}
        {darkSrc ? <source srcSet={darkSrc} media="(prefers-color-scheme: dark)" width={width} height={height} /> : null}
        {webp ? <source type="image/webp" srcSet={webp.srcSet} sizes={webp.sizes} width={width} height={height} /> : null}
        <img
          className="device__screen"
          src={src}
          width={width}
          height={height}
          alt={alt}
          fetchPriority={priority ? "high" : "auto"}
          decoding="sync"
        />
      </picture>
    </div>
  );
}
