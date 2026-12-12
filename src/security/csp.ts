import security from "@config/security.json";

type Directives = Record<string, string[]>;

/** Builds the Content-Security-Policy value from config/security.json for one request nonce. */
export function buildCsp(nonce: string, dev = false, config: { csp: Directives; devOnly: Directives } = security): string {
  const names = new Set([...Object.keys(config.csp), ...(dev ? Object.keys(config.devOnly) : [])]);
  return [...names]
    .map((name) => {
      const sources = [...(config.csp[name] ?? []), ...(dev ? (config.devOnly[name] ?? []) : [])];
      return [name, ...sources.map((source) => source.replaceAll("{nonce}", nonce))].join(" ");
    })
    .join("; ");
}

/** A fresh base64 nonce; Web Crypto works in both the Node and edge runtimes. */
export function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}
