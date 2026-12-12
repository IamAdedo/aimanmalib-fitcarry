// Server only. Whether the check form offers the AI parts: "Read my quote" (photo, PDF or pasted text) on step 1 and Ask
// FitCarry under the result. They are offered only when AI is switched on in config/limits.json ("aiEnabled") and a key
// is set; FITCARRY_READER=on shows them without a key so browser tests can answer /api/extract and /api/ask with
// fixtures. Switched off, the form is the hand-entry form alone and the result has no Ask panel.
import { limitsConfig } from "./settings";

type Env = Record<string, string | undefined>;

export function readerAvailable(env: Env = process.env, limits: { aiEnabled: boolean } = limitsConfig): boolean {
  if (!limits.aiEnabled) return false;
  return env.FITCARRY_READER === "on" || Boolean(env.ANTHROPIC_API_KEY);
}
