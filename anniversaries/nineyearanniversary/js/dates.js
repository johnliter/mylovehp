/**
 * Chapter IX — dates.js
 * Calendar arithmetic on whole dates in America/Chicago, so the count changes
 * at local midnight rather than at the viewer's UTC offset.
 */
export const WEDDING = Object.freeze({ y: 2017, m: 12, d: 27 });
export const NINTH = Object.freeze({ y: 2026, m: 12, d: 27 });
export const TIME_ZONE = "America/Chicago";

/** Calendar date ({y, m, d}) for an instant in the given time zone. */
export function dateInZone(instant = new Date(), timeZone = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(instant);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

export function daysBetween(a, b) {
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
}

/** Whole years of marriage completed on the given calendar date. */
export function yearsMarried(today) {
  const beforeAnniversary = today.m < WEDDING.m || (today.m === WEDDING.m && today.d < WEDDING.d);
  return Math.max(0, today.y - WEDDING.y - (beforeAnniversary ? 1 : 0));
}

const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n) => words[n] ?? String(n);
const fmt = (n) => n.toLocaleString("en-US");

/** The sentence shown under the finished tree. */
export function measureSentence(today) {
  const days = daysBetween(WEDDING, today);
  const years = yearsMarried(today);
  const untilNinth = daysBetween(today, NINTH);

  if (days < 0) return "Our story has not begun yet.";
  if (untilNinth > 1) return `Today is day ${fmt(days)} of our marriage. Nine years arrives in ${fmt(untilNinth)} days.`;
  if (untilNinth === 1) return `Today is day ${fmt(days)} of our marriage. Nine years arrives tomorrow.`;
  if (today.m === WEDDING.m && today.d === WEDDING.d) {
    return `Today we have been married ${word(years)} years — ${fmt(days)} days, and every one of them counts.`;
  }
  return `${word(years).replace(/^./, (c) => c.toUpperCase())} years and counting — today is day ${fmt(days)} of our marriage.`;
}
