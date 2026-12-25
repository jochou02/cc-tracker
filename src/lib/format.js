import { Cadence } from "../data/definitions.js";
import { daysBetween, parseISODate } from "../utils/dates.js";

const CADENCE_LABELS = {
  [Cadence.MONTHLY]: "Monthly",
  [Cadence.QUARTERLY]: "Quarterly",
  [Cadence.BIANNUAL]: "Twice a year",
  [Cadence.ANNUAL]: "Annual",
  [Cadence.EVERY_4_YEARS]: "Every 4 years",
};

export function formatMoney(amount) {
  return `$${amount.toLocaleString("en-US")}`;
}

export function formatAmount(amount) {
  return amount > 0 ? formatMoney(amount) : "No cash value";
}

export function formatCadence(cadence) {
  return CADENCE_LABELS[cadence] ?? cadence;
}

export function formatDate(iso, { withYear = false } = {}) {
  return parseISODate(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: withYear ? "numeric" : undefined,
    timeZone: "UTC",
  });
}

export function formatDateRange(startISO, endISO) {
  return `${formatDate(startISO, { withYear: true })} – ${formatDate(endISO, { withYear: true })}`;
}

export function formatDaysLeft(days) {
  if (days <= 0) return "Ends today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

/** Next occurrence of an "MM-DD" anniversary on or after today. */
export function nextAnniversary(mmdd, today) {
  const thisYear = Number(today.slice(0, 4));
  const candidate = `${thisYear}-${mmdd}`;
  const iso = candidate >= today ? candidate : `${thisYear + 1}-${mmdd}`;
  return { iso, days: daysBetween(today, iso) };
}
