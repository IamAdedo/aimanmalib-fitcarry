/** Replaces every run of at least `minDigits` digits (phone and account numbers) with the same number of '•'. */
export function maskLongDigits(text: string, minDigits: number): string {
  // Digits may be split by single spaces or dashes ("0803 123 4567"); the whole run is masked.
  const run = new RegExp(`\\d(?:[ -]?\\d){${Math.max(0, minDigits - 1)},}`, "g");
  return text.replace(run, (match) => match.replace(/\d/g, "•"));
}
