import { ShotPicture, type Shot } from "./ShotPicture";

/** A real screenshot of the live product inside a drawn phone. The frame is CSS only. */
export function DeviceFrame({ alt, priority, ...shot }: Shot & { alt: string; priority?: boolean }) {
  return (
    <div className="device device--phone">
      <ShotPicture {...shot} alt={alt} className="device__screen" priority={priority} />
    </div>
  );
}
