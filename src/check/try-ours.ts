// "No quote to hand? Try ours" (config/check.json tryOurs): one tap sends the made-up quote photo under public/ to the live
// reader, like a photo the buyer took. When the reader is off, at its limit or does not answer, the lines come from the
// model's kept reading of the same made-up quote (data/samples/<savedReading>.json), and the buyer is told they are saved.
import type { Reading } from "@/ai/reading";
import { readQuoteFrom, type ReadOutcome, type ReadProblem } from "./reader-client";

/** What the server hands the check form: the photo to send, its small picture, and the saved reading to fall back on. */
export interface TryOurs {
  photo: string;
  thumb: string;
  saved: Reading | null;
  /** The day the saved reading was made (YYYY-MM-DD). */
  savedOn: string | null;
}

export type OursOutcome =
  | { ok: true; reading: Reading; saved: false }
  | { ok: true; reading: Reading; saved: true; problem: ReadProblem }
  | { ok: false; problem: ReadProblem };

type Read = (input: File) => Promise<ReadOutcome>;

/**
 * Fetches our photo, sends it to the reader, and falls back to the saved reading when the live read fails. With the reader
 * switched off (`live` false) nothing is fetched or sent: the saved reading answers at once.
 */
export async function readOurs(
  ours: TryOurs,
  read: Read = readQuoteFrom,
  get: typeof fetch = fetch,
  live = true,
): Promise<OursOutcome> {
  if (!live) return ours.saved ? { ok: true, reading: ours.saved, saved: true, problem: "resting" } : { ok: false, problem: "resting" };
  let outcome: ReadOutcome;
  try {
    const response = await get(ours.photo);
    if (!response.ok) throw new Error(String(response.status));
    const blob = await response.blob();
    const name = ours.photo.split("/").pop() || "quote.jpg";
    outcome = await read(new File([blob], name, { type: blob.type || "image/jpeg" }));
  } catch {
    outcome = { ok: false, problem: "network" };
  }
  if (outcome.ok) return { ok: true, reading: outcome.reading, saved: false };
  if (ours.saved) return { ok: true, reading: ours.saved, saved: true, problem: outcome.problem };
  return { ok: false, problem: outcome.problem };
}
