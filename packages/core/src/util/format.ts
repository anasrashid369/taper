export const fixed = (n: number, digits = 1): string => n.toFixed(digits).replace(/\.0+$/, '');
export const signed = (n: number, digits = 2): string => `${n >= 0 ? '+' : ''}${n.toFixed(digits)}`;
export const thousands = (n: number): string => Math.round(n).toLocaleString('en-US');
