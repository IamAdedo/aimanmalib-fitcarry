import { describe, expect, it } from "vitest";
import offline from "../config/offline.json";
import { buildCsp } from "@/security/csp";
import { offlineSettings } from "@/offline/settings";
import { classify, pageFiles, worker, workerSource, type OfflineSettings } from "@/offline/worker";
import { GET } from "@/app/sw.js/route";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

const origin = "https://example.test";
type Req = { url: string; method: string; mode: string };
type Kept = Map<string, Response>;

/** A stand-in for the worker global: caches keyed by address, a network that can be switched off, and the listeners. */
function fakeWorker(settings: OfflineSettings, site: Record<string, string>) {
  const stores = new Map<string, Kept>();
  const listeners: Record<string, (event: unknown) => void> = {};
  const state = { online: true, fetched: [] as string[] };
  const key = (r: string | Req) => new URL(typeof r === "string" ? r : r.url, origin).href;
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const kept = stores.get(name)!;
    return {
      put: async (r: string | Req, res: Response) => void kept.set(key(r), res),
      match: async (r: string | Req, o?: { ignoreSearch?: boolean }) => {
        const want = new URL(key(r));
        for (const [k, res] of kept) {
          const have = new URL(k);
          if (k === want.href || (o?.ignoreSearch && have.pathname === want.pathname)) return res.clone();
        }
        return undefined;
      },
      keys: async () => [...kept.keys()],
      delete: async (k: string) => kept.delete(k),
    };
  };
  const self = {
    location: { origin },
    caches: { open, keys: async () => [...stores.keys()], delete: async (n: string) => stores.delete(n) },
    clients: { claim: async () => undefined },
    skipWaiting: async () => undefined,
    Response,
    addEventListener: (type: string, fn: (event: unknown) => void) => (listeners[type] = fn),
    fetch: async (r: string | Req) => {
      if (!state.online) throw new TypeError("offline");
      const path = new URL(key(r)).pathname;
      state.fetched.push(path);
      const body = site[path];
      const res = new Response(body ?? "missing", { status: body === undefined ? 404 : 200 });
      Object.defineProperty(res, "type", { value: "basic" });
      return res;
    },
  };
  worker(self, settings, classify, pageFiles);
  async function lifecycle(type: "install" | "activate") {
    let wait: Promise<unknown> = Promise.resolve();
    listeners[type]!({ waitUntil: (p: Promise<unknown>) => (wait = p) });
    await wait;
  }
  async function request(path: string, mode = "navigate"): Promise<Response | "network"> {
    let answer: Promise<Response> | undefined;
    listeners.fetch!({ request: { url: origin + path, method: "GET", mode }, respondWith: (p: Promise<Response>) => (answer = p) });
    return answer ? await answer : "network";
  }
  async function text(path: string, mode = "navigate"): Promise<string> {
    const answer = await request(path, mode);
    return answer === "network" ? answer : answer.text();
  }
  return { state, stores, lifecycle, request, text };
}

const settings = offlineSettings("abc123");
const site = {
  "/": '<script src="/_next/static/chunks/main.js"></script>',
  "/check": '<link rel="stylesheet" href="/_next/static/css/check.css"><script src="/_next/static/chunks/check.js" async></script>',
  "/offline": "<h1>You're offline</h1>",
  "/about": "<h1>About</h1>",
  "/_next/static/chunks/main.js": "main",
  "/_next/static/chunks/check.js": "check",
  "/_next/static/css/check.css": "css",
};

describe("offline use (ADR 0065)", () => {
  it("sends pages network first, keeps files, and leaves the API and the worker itself to the network", () => {
    expect(classify("/check", "navigate", settings)).toBe("page");
    expect(classify("/s/abc", "navigate", settings)).toBe("page");
    expect(classify("/_next/static/chunks/a.js", "no-cors", settings)).toBe("file");
    expect(classify("/api/ask", "cors", settings)).toBe("network");
    expect(classify("/api/health", "navigate", settings)).toBe("network");
    expect(classify("/sw.js", "same-origin", settings)).toBe("network");
    expect(classify("/check", "cors", settings)).toBe("network");
  });

  it("finds the scripts and style sheets a page names", () => {
    expect(pageFiles(site["/check"])).toEqual(["/_next/static/css/check.css", "/_next/static/chunks/check.js"]);
    expect(pageFiles('self.__next_f.push([1,"/_next/static/chunks/x.js\\"])')).toEqual(["/_next/static/chunks/x.js"]);
  });

  it("keeps the check, its scripts and the offline page when it installs, and answers them with no connection", async () => {
    const w = fakeWorker(settings, site);
    await w.lifecycle("install");
    await w.lifecycle("activate");
    w.state.online = false;
    expect(await w.text("/check?step=result")).toBe(site["/check"]);
    expect(await w.text("/_next/static/chunks/check.js", "no-cors")).toBe("check");
    expect(await w.text("/about")).toBe(site["/offline"]);
    expect(await w.request("/api/ask", "cors")).toBe("network");
  });

  it("keeps a page opened online and shows that copy offline, the same address first", async () => {
    const w = fakeWorker({ ...settings, precache: [] }, { ...site, "/s/one": "shared one" });
    await w.lifecycle("install");
    await w.request("/s/one");
    w.state.online = false;
    expect(await w.text("/s/one")).toBe("shared one");
  });

  it("drops the caches of an earlier deploy and keeps no more pages than pagesMax", async () => {
    const old = fakeWorker(offlineSettings("old"), site);
    await old.lifecycle("install");
    const w = fakeWorker({ ...settings, pagesMax: 2 }, site);
    for (const [name, kept] of old.stores) w.stores.set(name, kept);
    await w.lifecycle("install");
    await w.lifecycle("activate");
    expect([...w.stores.keys()].sort()).toEqual([`${offline.cachePrefix}files-abc123`, `${offline.cachePrefix}pages-abc123`]);
    for (const path of ["/", "/check", "/about"]) await w.request(path);
    expect(w.stores.get(`${offline.cachePrefix}pages-abc123`)!.size).toBe(2);
  });

  it("serves /sw.js as runnable script with no-store, built from config/offline.json", async () => {
    const response = GET();
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Content-Type")).toMatch(/javascript/);
    const source = await response.text();
    expect(() => new Function("self", source)).not.toThrow();
    for (const path of [...offline.precache, offline.fallback, ...offline.never]) expect(source).toContain(JSON.stringify(path));
    expect(workerSource(settings)).toContain('"abc123"');
  });

  it("lets the page register a worker from its own origin under the strict script policy", () => {
    const csp = buildCsp("n");
    expect(csp.split("; ")).toContain("worker-src 'self'");
  });

  it("says it in English and Malay", () => {
    expect(Object.keys(ms.offline)).toEqual(Object.keys(en.offline));
    expect(en.offline.title).toBeTruthy();
  });
});
