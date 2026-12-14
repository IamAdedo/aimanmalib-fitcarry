import en from "@messages/en.json";
import ms from "@messages/ms.json";
import pcm from "@messages/pcm.json";
import ha from "@messages/ha.json";
import yo from "@messages/yo.json";
import ig from "@messages/ig.json";
import { defaultLocale, type Locale } from "@/config/site";

type Tree = { [key: string]: string | Tree };

// Pidgin (pcm), Hausa (ha), Yoruba (yo) and Igbo (ig) are partial: they carry some strings only, and every other key
// falls back to English (config/site.json partialLocales, ADR 0023 and 0035).
const catalogs: Record<Locale, Tree> = { en, ms, pcm, ha, yo, ig };

/** Looks up a dotted key ("home.title"). Falls back to the default locale, then to the key itself. */
export function translate(locale: Locale, key: string): string {
  return lookup(catalogs[locale], key) ?? lookup(catalogs[defaultLocale], key) ?? key;
}

export function translator(locale: Locale) {
  return (key: string) => translate(locale, key);
}

function lookup(tree: Tree, key: string): string | undefined {
  let node: string | Tree | undefined = tree;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = node[part];
  }
  return typeof node === "string" ? node : undefined;
}
