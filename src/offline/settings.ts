import offline from "@config/offline.json";
import type { OfflineSettings } from "./worker";

/** Whether pages register /sw.js (config/offline.json enabled). */
export const offlineEnabled: boolean = offline.enabled;

/** The worker's settings: config/offline.json plus the running build, so each deploy starts fresh caches and the
 *  previous ones are removed when the new worker takes over. */
export function offlineSettings(version = process.env.GIT_SHA ?? "dev"): OfflineSettings {
  const { precache, fallback, never, files, pagesMax, filesMax, cachePrefix } = offline;
  return { version, cachePrefix, precache, fallback, never, files, pagesMax, filesMax };
}
