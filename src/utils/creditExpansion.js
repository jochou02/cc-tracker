import { CARD_DEFINITIONS, Cadence, PeriodType } from "../data/definitions.js";
import { toISODate, addMonths, addDays, startOfYear, endOfYear } from "./dates.js";

const MONTHS_PER_PERIOD = {
  [Cadence.MONTHLY]: 1,
  [Cadence.QUARTERLY]: 3,
  [Cadence.BIANNUAL]: 6,
  [Cadence.ANNUAL]: 12,
  [Cadence.EVERY_4_YEARS]: 48,
};

// Periods are stepped from a fixed leap year so that the same card always yields the
// same periods, whichever year is being viewed. Instance IDs depend on this.
const ORIGIN_YEAR = 2000;

export function expandCreditsForUserAndYear(userConfig, year) {
  const instances = [];

  for (const userCard of userConfig.cards) {
    const cardDef = CARD_DEFINITIONS[userCard.id];
    if (!cardDef) {
      throw new Error(`Unknown card definition: ${userCard.id}`);
    }

    for (const creditConfig of cardDef.credits) {
      for (const period of generatePeriods(userCard, creditConfig, year)) {
        const instance = createCreditInstance(userCard.id, creditConfig, period);
        if (isWithinLifetime(instance, userCard, creditConfig)) {
          instances.push(instance);
        }
      }
    }
  }

  return instances;
}

function generatePeriods(userCard, creditConfig, year) {
  const monthStep = MONTHS_PER_PERIOD[creditConfig.cadence];
  if (!monthStep) {
    throw new Error(`Unsupported cadence: ${creditConfig.cadence}`);
  }

  const origin = periodOrigin(userCard, creditConfig);
  const yearStart = startOfYear(year);
  const yearEnd = endOfYear(year);
  const periods = [];

  // Start from the year before so a period straddling Jan 1 is included. Stepping by
  // whole multiples of the origin stops month-end clamping from drifting over time.
  let index = Math.floor(((year - ORIGIN_YEAR - 1) * 12) / monthStep);

  for (;;) {
    const startDate = addMonths(origin, index * monthStep);
    if (startDate > yearEnd) break;

    const endDate = addDays(addMonths(origin, (index + 1) * monthStep), -1);
    if (endDate >= yearStart) {
      periods.push({ startDate, endDate });
    }
    index += 1;
  }

  return periods;
}

function periodOrigin(userCard, creditConfig) {
  if (creditConfig.periodType === PeriodType.ANNIVERSARY && userCard.anniversaryDate) {
    const [month, day] = userCard.anniversaryDate.split("-").map(Number);
    return new Date(Date.UTC(ORIGIN_YEAR, month - 1, day));
  }
  return new Date(Date.UTC(ORIGIN_YEAR, 0, 1));
}

/**
 * Drops periods outside the time a card was held (userCard.openedDate / closedDate) or
 * a credit was offered (creditConfig.validFrom / validTo). All are optional ISO dates.
 * Use these rather than deleting a credit, so past years keep their history.
 */
function isWithinLifetime(instance, userCard, creditConfig) {
  const starts = [userCard.openedDate, creditConfig.validFrom].filter(Boolean);
  const ends = [userCard.closedDate, creditConfig.validTo].filter(Boolean);
  return (
    starts.every(date => instance.endISO >= date) &&
    ends.every(date => instance.startISO <= date)
  );
}

function createCreditInstance(cardId, creditConfig, period) {
  const startISO = toISODate(period.startDate);
  const endISO = toISODate(period.endDate);
  const startMonth = period.startDate.getUTCMonth() + 1;

  return {
    // Persisted as the key for a user's marks: changing this format orphans existing data.
    id: `${cardId}_${creditConfig.creditId}_${startISO}_${endISO}`,
    cardId,
    creditId: creditConfig.creditId,
    // amountByMonth overrides the amount for periods starting in a given month (1-12).
    amount: creditConfig.amountByMonth?.[startMonth] ?? creditConfig.amount,
    description: creditConfig.description ?? "",
    cadence: creditConfig.cadence,
    periodType: creditConfig.periodType,
    startISO,
    endISO,
  };
}
