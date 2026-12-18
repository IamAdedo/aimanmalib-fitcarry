// The service worker behind /sw.js (ADR 0065). Both functions below are sent to the browser as their own source text
// (Function.prototype.toString), so they must not use anything from outside their own body: no imports, no helpers.

export type OfflineSettings = {
  version: string;
  cachePrefix: string;
  precache: string[];
  fallback: string;
  never: string[];
  files: string[];
  pagesMax: number;
  filesMax: number;
};

export type RequestKind = "page" | "file" | "network";

/** Which way the worker answers a same-origin GET: a page (network first, kept copy offline), a file (kept copy
 *  first) or the network alone. */
export function classify(path: string, mode: string, s: Pick<OfflineSettings, "never" | "files">): RequestKind {
  if (s.never.some((p) => path.startsWith(p))) return "network";
  if (mode === "navigate") return "page";
  if (s.files.some((p) => path.startsWith(p))) return "file";
  return "network";
}

/** The script URLs and style sheets a page names, so the precache pages work offline before they are opened. */
export function pageFiles(html: string): string[] {
  const found = html.match(/\/_next\/static\/[^"'\s)\\]+/g) ?? [];
  return [...new Set(found)];
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the worker global is typed loosely so this file needs no webworker lib */
export function worker(self: any, s: OfflineSettings, kindOf: typeof classify, filesIn: typeof pageFiles): void {
  const pages = s.cachePrefix + "pages-" + s.version;
  const files = s.cachePrefix + "files-" + s.version;

  async function trim(name: string, max: number) {
    const cache = await self.caches.open(name);
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
  }

  async function keepFile(url: string) {
    try {
      const response = await self.fetch(url, { credentials: "same-origin" });
      if (response.ok) await (await self.caches.open(files)).put(url, response);
    } catch {
      // A file that fails now is fetched again when a page asks for it.
    }
  }

  async function precache() {
    const cache = await self.caches.open(pages);
    for (const path of [...s.precache, s.fallback]) {
      try {
        const response = await self.fetch(path, { credentials: "same-origin" });
        if (!response.ok) continue;
        const html = await response.clone().text();
        await cache.put(path, response);
        for (const url of filesIn(html)) await keepFile(url);
      } catch {
        // Offline while installing: the page is kept the next time it opens.
      }
    }
  }

  async function page(request: any) {
    const cache = await self.caches.open(pages);
    try {
      const response = await self.fetch(request);
      if (response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
        await trim(pages, s.pagesMax);
      }
      return response;
    } catch {
      return (
        (await cache.match(request)) ??
        (await cache.match(request, { ignoreSearch: true })) ??
        (await cache.match(s.fallback)) ??
        self.Response.error()
      );
    }
  }

  async function file(request: any) {
    const cache = await self.caches.open(files);
    const kept = await cache.match(request);
    if (kept) return kept;
    const response = await self.fetch(request);
    if (response.ok && response.type === "basic") {
      await cache.put(request, response.clone());
      await trim(files, s.filesMax);
    }
    return response;
  }

  self.addEventListener("install", (event: any) => {
    event.waitUntil(precache().then(() => self.skipWaiting()));
  });

  self.addEventListener("activate", (event: any) => {
    event.waitUntil(
      self.caches
        .keys()
        .then((names: string[]) =>
          Promise.all(names.filter((n) => n.startsWith(s.cachePrefix) && n !== pages && n !== files).map((n) => self.caches.delete(n))),
        )
        .then(() => self.clients.claim()),
    );
  });

  self.addEventListener("fetch", (event: any) => {
    const request = event.request;
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    const kind = kindOf(url.pathname, request.mode, s);
    if (kind === "page") event.respondWith(page(request));
    else if (kind === "file") event.respondWith(file(request));
  });
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** The text of /sw.js: the settings, the two helpers and the worker, called once. */
export function workerSource(s: OfflineSettings): string {
  return [
    "const classify = " + classify.toString() + ";",
    "const pageFiles = " + pageFiles.toString() + ";",
    "(" + worker.toString() + ")(self, " + JSON.stringify(s) + ", classify, pageFiles);",
    "",
  ].join("\n");
}
