/**
 * Display wording for the rules' advice text. The rules' text is left exactly as it is; this only
 * says the same numbers in a way that reads right, on Today and in the landing page preview.
 */

/** A hyphen used as a minus sign, as in "-0.4 kg", but not a range such as "0.5-1%". */
const HYPHEN_MINUS = /(^|[\s(])-(?=\d)/g;

/** Only the minus signs: for text this app writes itself. */
export const trueMinus = (text: string) => text.replace(HYPHEN_MINUS, '$1−');

export function displayText(text: string): string {
  return (
    text
      // "Gaining -0.01 kg a week" when the scale did not move up at all.
      .replace(/Gaining ([+-]?\d+(?:\.\d+)?) kg a week/g, (whole, n: string) => {
        const v = Number(n);
        if (v > 0 && Number(Math.abs(v).toFixed(2)) > 0) return whole;
        const shown = Number(Math.abs(v).toFixed(2)) === 0 ? Math.abs(v).toFixed(2) : n;
        return `Not gaining (${shown} kg a week)`;
      })
      // "Scale is on plan: +0.00 kg a week": a sign on zero reads as a gain.
      .replace(/: [+-]?0\.00 kg a week/g, ': no change in weight')
      // "went from 75 to 75 kg": nothing went anywhere.
      .replace(/went from (\d+(?:\.\d+)?) to \1 kg/g, 'stayed at $1 kg')
      .replace(HYPHEN_MINUS, '$1−')
  );
}
