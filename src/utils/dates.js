// Two kinds of date live in this app, and mixing them caused a last-day-of-period bug:
//  - Periods are calendar dates ("YYYY-MM-DD"), built in UTC so they never shift with the viewer's zone.
//  - "Today" is the viewer's local calendar date.
// Compare the two as ISO strings. Never compare a period to the current instant.

export function parseISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISODate(date) {
  return date.toISOString().slice(0, 10);
}

/** The viewer's local calendar date as YYYY-MM-DD. */
export function localISODate(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function startOfYear(year) {
  return new Date(Date.UTC(year, 0, 1));
}

export function endOfYear(year) {
  return new Date(Date.UTC(year, 11, 31));
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

/** Adds calendar months, clamping to month end (Jan 31 + 1 month = Feb 28). */
export function addMonths(date, months) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
}

/** Whole days from one ISO date to another; negative if `to` is earlier. */
export function daysBetween(fromISO, toISO) {
  return Math.round((parseISODate(toISO) - parseISODate(fromISO)) / 86_400_000);
}
