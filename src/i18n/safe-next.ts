const PROBE_ORIGIN = "http://fitcarry.invalid";

/**
 * Only same-site relative paths are allowed as redirect targets after switching language.
 * Control characters and whitespace are rejected outright: browsers strip tabs and newlines
 * from a Location header, which would turn "/\t/evil.example" into "//evil.example".
 * The remaining value is parsed against a fixed probe origin and accepted only if the
 * origin survives, so any scheme-relative or absolute form falls back to "/".
 * URL parsing normalises dot segments ("/.//x", "/%2e//x", "/a/..//x" all become "//x"),
 * so the final string is checked again: a result that a browser would read as
 * scheme-relative also falls back to "/".
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  if (/[\u0000-\u001F\u007F\s]/.test(value)) return "/";
  let parsed: URL;
  try {
    parsed = new URL(value, PROBE_ORIGIN);
  } catch {
    return "/";
  }
  if (parsed.origin !== PROBE_ORIGIN) return "/";
  const result = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (!result.startsWith("/") || result.startsWith("//") || result.startsWith("/\\")) return "/";
  return result;
}
