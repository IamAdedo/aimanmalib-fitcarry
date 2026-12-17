import type { CSSProperties } from "react";
import { ShotPicture, type Shot } from "./ShotPicture";

/** A real screenshot of the live product inside a drawn phone. The frame is CSS only; --shot-tall (the picture's height
 *  over its width) lets the stylesheet size the frame to fit a window's height (ADR 0053). */
export function DeviceFrame({ alt, priority, ...shot }: Shot & { alt: string; priority?: boolean }) {
  const style = { "--shot-tall": (shot.height / shot.width).toFixed(4) } as CSSProperties;
  return (
    <div className="device device--phone" style={style}>
      <ShotPicture {...shot} alt={alt} className="device__screen" priority={priority} />
    </div>
  );
}
