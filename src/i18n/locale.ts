import { cookies } from "next/headers";
import { defaultLocale, isLocale, siteConfig, type Locale } from "@/config/site";

/** The visitor's language comes from one preference cookie; nothing else is stored. */
export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(siteConfig.localeCookie)?.value;
  return isLocale(value) ? value : defaultLocale;
}
