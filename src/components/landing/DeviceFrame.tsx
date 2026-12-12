/** A real screenshot of the live product inside a drawn device: a phone (hero) or a browser window (What you get).
 *  The frame is CSS only; the picture is a plain <img> with its real size so the page does not jump while it loads.
 *  Not lazy-loaded: WebKit left the lower picture blank in full-page captures, and both pictures are small. */
export function DeviceFrame({
  kind,
  src,
  width,
  height,
  alt,
  priority = false,
}: {
  kind: "phone" | "browser";
  src: string;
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
      {/* eslint-disable-next-line @next/next/no-img-element -- a static screenshot; no resizing service is needed */}
      <img
        className="device__screen"
        src={src}
        width={width}
        height={height}
        alt={alt}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
      />
    </div>
  );
}
