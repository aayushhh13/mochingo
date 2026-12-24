/* Mochingo is for ages 13 and over. From 13 to 17 a parent or guardian has to give permission.
   Only month and year are asked, so in the birthday month itself the younger group still counts. */
export const MIN_AGE = 13;
export const ADULT = 18;

/* 'child' (no account), 'teen' (needs a parent), 'adult', or null when the date is not usable */
export function ageGroup(year, month, now = new Date()) {
  if (!(year > 1900 && month >= 1 && month <= 12)) return null;
  const months = (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);
  if (months > ADULT * 12) return 'adult';
  return months > MIN_AGE * 12 ? 'teen' : 'child';
}
