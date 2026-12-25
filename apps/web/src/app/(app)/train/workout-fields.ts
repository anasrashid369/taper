/** Shared by the form and the server: field names and the row limit. No other imports, so it is cheap on the client. */
export const MAX_SETS = 8;

/** Field names for one row: `w0`/`r0`, `w1`/`r1`, ... */
export const weightField = (i: number) => `w${i}`;
export const repsField = (i: number) => `r${i}`;

/** "1 set", "3 sets". */
export const setCount = (n: number) => `${n} set${n === 1 ? '' : 's'}`;
