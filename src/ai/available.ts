// Server only. Whether the check form offers "Read my quote" (photo, PDF or pasted text). It is offered only when AI is
// switched on in config/limits.json ("aiEnabled") and a key is set; FITCARRY_READER=on shows it without a key so browser
// tests can answer /api/extract with a fixture. Switched off, the form is the hand-entry form alone.
import { limitsConfig } from "./settings";

type Env = Record<string, string | undefined>;

export function readerAvailable(env: Env = process.env, limits: { aiEnabled: boolean } = limitsConfig): boolean {
  if (!limits.aiEnabled) return false;
  return env.FITCARRY_READER === "on" || Boolean(env.ANTHROPIC_API_KEY);
}
