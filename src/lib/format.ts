export const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export const fmtK = (n: number) =>
  Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : Math.abs(n) >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : fmt(n);

/** Parses a `YYYY-MM-DD` date column as a local date. */
export const parseDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** "17/11/26" (prototype `d`) */
export const dShort = (x: Date) => `${x.getDate()}/${x.getMonth() + 1}/${String(x.getFullYear()).slice(2)}`;

export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 864e5);
