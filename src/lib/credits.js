import { CARD_DEFINITIONS, CREDIT_DEFINITIONS, CardType } from "../data/definitions.js";
import { daysBetween } from "../utils/dates.js";

export const CreditStatus = Object.freeze({
  USED: "used",
  ACTIVE: "active",
  UPCOMING: "upcoming",
  MISSED: "missed",
});

export const SortMode = Object.freeze({
  DEADLINE: "deadline",
  VALUE: "value",
  CARD: "card",
});

const URGENCY_GROUPS = [
  { key: "week", label: "Within 7 days", maxDays: 7 },
  { key: "month", label: "Within 30 days", maxDays: 30 },
  { key: "later", label: "Later", maxDays: Infinity },
];

const CARD_TYPE_GROUPS = [
  { type: CardType.HOTEL, label: "Hotel cards" },
  { type: CardType.TRAVEL, label: "Travel cards" },
  { type: CardType.GENERAL, label: "General cards" },
];

/** A card's own name for the credit if it sets one (e.g. "Free Night (up to 35k)"), else the shared name. */
export function creditName(creditId, cardId) {
  const cardCredit = CARD_DEFINITIONS[cardId]?.credits.find(credit => credit.creditId === creditId);
  return cardCredit?.name ?? CREDIT_DEFINITIONS[creditId]?.name ?? creditId;
}

export function cardName(cardId) {
  return CARD_DEFINITIONS[cardId]?.name ?? cardId;
}

/** Key for hiding a credit on a card. It applies to every period, past and future. */
export function hiddenKey(cardId, creditId) {
  return `${cardId}:${creditId}`;
}

export function isActiveOn(instance, today) {
  return instance.startISO <= today && today <= instance.endISO;
}

export function creditStatus(instance, today, entry) {
  if (entry?.checked) return CreditStatus.USED;
  if (today < instance.startISO) return CreditStatus.UPCOMING;
  if (today > instance.endISO) return CreditStatus.MISSED;
  return CreditStatus.ACTIVE;
}

export function isUrgent(daysLeft) {
  return daysLeft <= URGENCY_GROUPS[0].maxDays;
}

/** Credits usable today, annotated for display. */
export function expiringItems({ instances, creditState, hidden, today, showUsed, showHidden }) {
  return instances
    .filter(instance => isActiveOn(instance, today))
    .map(instance => {
      const entry = creditState[instance.id];
      return {
        instance,
        entry,
        used: !!entry?.checked,
        hidden: hidden.has(hiddenKey(instance.cardId, instance.creditId)),
        daysLeft: daysBetween(today, instance.endISO),
      };
    })
    .filter(item => (showUsed || !item.used) && (showHidden || !item.hidden));
}

/** Arranges items into labelled groups for the selected sort. */
export function arrangeExpiring(items, sort) {
  const sorted = [...items].sort(sort === SortMode.VALUE ? byValue : byDeadline);

  if (sort === SortMode.VALUE) {
    return sorted.length ? [{ key: "all", label: null, items: sorted }] : [];
  }

  if (sort === SortMode.CARD) {
    const groups = new Map();
    for (const item of sorted) {
      const { cardId } = item.instance;
      if (!groups.has(cardId)) {
        groups.set(cardId, { key: cardId, label: cardName(cardId), items: [] });
      }
      groups.get(cardId).items.push(item);
    }
    return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
  }

  let minDays = -Infinity;
  const groups = [];
  for (const { key, label, maxDays } of URGENCY_GROUPS) {
    const lower = minDays;
    const groupItems = sorted.filter(item => item.daysLeft > lower && item.daysLeft <= maxDays);
    if (groupItems.length) groups.push({ key, label, items: groupItems });
    minDays = maxDays;
  }
  return groups;
}

/** Cash value still unused among the items, overall and ending within 30 days. */
export function summarizeExpiring(items) {
  const unused = items.filter(item => !item.used && !item.hidden);
  const sum = list => list.reduce((total, item) => total + item.instance.amount, 0);
  return {
    count: unused.length,
    total: sum(unused),
    soonTotal: sum(unused.filter(item => item.daysLeft <= 30)),
  };
}

/** Groups a user's cards by type, keeping configured order within each group. */
export function groupCardsByType(userCards) {
  return CARD_TYPE_GROUPS
    .map(({ type, label }) => ({
      type,
      label,
      cards: userCards.filter(card => CARD_DEFINITIONS[card.id]?.type === type),
    }))
    .filter(group => group.cards.length > 0);
}

function byDeadline(a, b) {
  return (
    Number(a.used) - Number(b.used) ||
    a.daysLeft - b.daysLeft ||
    b.instance.amount - a.instance.amount ||
    byName(a, b)
  );
}

function byValue(a, b) {
  return (
    Number(a.used) - Number(b.used) ||
    b.instance.amount - a.instance.amount ||
    a.daysLeft - b.daysLeft ||
    byName(a, b)
  );
}

function byName(a, b) {
  return (
    creditName(a.instance.creditId, a.instance.cardId).localeCompare(creditName(b.instance.creditId, b.instance.cardId)) ||
    cardName(a.instance.cardId).localeCompare(cardName(b.instance.cardId))
  );
}
