export const fixed = (n: number, digits = 1): string => n.toFixed(digits).replace(/\.0+$/, '');
export const signed = (n: number, digits = 2): string => `${n >= 0 ? '+' : ''}${n.toFixed(digits)}`;
export const thousands = (n: number): string => Math.round(n).toLocaleString('en-US');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2027-11-02" -> "2 Nov". Reads only the key, so it never shifts with time zones. */
export const shortDate = (key: string): string => `${Number(key.slice(8, 10))} ${MONTHS[Number(key.slice(5, 7)) - 1]}`;

/** Signed change that never prints "-0.00". */
export function signedChange(n: number, digits = 2): string {
  const r = Number(n.toFixed(digits));
  return `${r > 0 ? '+' : r < 0 ? '\u2212' : '\u00b1'}${Math.abs(r).toFixed(digits)}`;
}
