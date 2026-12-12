import { result, type Context } from "../context";
import type { CheckResult, ProtectionItem } from "../types";

/** Protection and installation lines the quote should list. */
export function safety(ctx: Context): CheckResult {
  const { expected, checkWhenMissing } = ctx.rules.checks.safety;
  const present = new Set(
    ctx.input.items
      .filter((i): i is ProtectionItem => i.category === "protection" && (i.qty === null || i.qty > 0))
      .map((i) => i.kind)
      .filter((k): k is NonNullable<ProtectionItem["kind"]> => Boolean(k)),
  );
  const missing = expected.filter((k) => !present.has(k as never));
  const missingKey = missing.filter((k) => checkWhenMissing.includes(k));
  const missingOther = missing.filter((k) => !checkWhenMissing.includes(k));
  const values = { missingKey, missingOther };
  if (missingKey.length) return result("check", "missing_key", values);
  if (missingOther.length) return result("question", "missing_other", values);
  return result("pass", "ok", values);
}

/** Warranty years for the main parts. A maker's warranty is not the installer's workmanship warranty. */
export function warranty(ctx: Context): CheckResult {
  const ask = ctx.rules.checks.warranty.askWhenMissing;
  const missing = ask.filter((cat) => {
    const lines = ctx.input.items.filter((i) => i.category === cat);
    return lines.length > 0 && lines.some((i) => i.warrantyYears === null || i.warrantyYears === undefined);
  });
  return missing.length ? result("question", "missing", { categories: missing }) : result("pass", "ok", { categories: [] });
}
