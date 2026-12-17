import site from "@config/site.json";

/** Icon sizes in pixels, from config/site.json app (ADR 0061); scripts/app-icons.ts draws them, src/app/manifest.ts lists them. */
export const appIcons = site.app.icons;

/** Public path of one manifest icon. */
export function manifestIconPath(size: number): string {
  return `/icons/icon-${size}.png`;
}
