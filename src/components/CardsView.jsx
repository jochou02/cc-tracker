import { useState } from "preact/hooks";
import { CARD_DEFINITIONS, PeriodType } from "../data/definitions.js";
import { creditName, groupCardsByType, hiddenKey } from "../lib/credits.js";
import { formatAmount, formatCadence, formatDate, formatMoney, nextAnniversary } from "../lib/format.js";
import { store } from "../state/appStore.js";
import { Panel } from "./common.jsx";
import { ChevronDownIcon } from "./icons.jsx";

const RENEWAL_SOON_DAYS = 45;

export function CardsView() {
  const userCards = store.user.value.cards;
  const [expanded, setExpanded] = useState(() => new Set());
  const allExpanded = expanded.size === userCards.length;

  function toggle(cardId) {
    const next = new Set(expanded);
    if (!next.delete(cardId)) next.add(cardId);
    setExpanded(next);
  }

  return (
    <div class="space-y-5">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-2xl font-semibold tracking-tight">Cards</h2>
        <button
          type="button"
          onClick={() => setExpanded(new Set(allExpanded ? [] : userCards.map(card => card.id)))}
          class="rounded-lg px-2 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          {allExpanded ? "Collapse all" : "Expand all"}
        </button>
      </div>

      {groupCardsByType(userCards).map(group => (
        <section key={group.type} aria-label={group.label}>
          <h3 class="mb-2 text-sm font-semibold text-gray-700">{group.label}</h3>
          <div class="space-y-2">
            {group.cards.map(card => (
              <CardPanel
                key={card.id}
                userCard={card}
                open={expanded.has(card.id)}
                onToggle={() => toggle(card.id)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function CardPanel({ userCard, open, onToggle }) {
  const card = CARD_DEFINITIONS[userCard.id];
  const panelId = `card-${userCard.id}`;
  const hiddenCount = card.credits.filter(credit =>
    store.hiddenSet.value.has(hiddenKey(userCard.id, credit.creditId))
  ).length;

  return (
    <Panel class="overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        class="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50"
      >
        <span class="min-w-0 flex-1">
          <span class="block font-medium">{card.name}</span>
          <span class="mt-0.5 block text-xs text-gray-600">
            {card.annualFee > 0 ? `${formatMoney(card.annualFee)}/yr` : "No annual fee"}
            {userCard.anniversaryDate && <Anniversary mmdd={userCard.anniversaryDate} />}
          </span>
        </span>
        <span class="shrink-0 text-xs text-gray-600">
          {card.credits.length} {card.credits.length === 1 ? "credit" : "credits"}
          {hiddenCount > 0 && ` · ${hiddenCount} hidden`}
        </span>
        <span class={`shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}>
          <ChevronDownIcon />
        </span>
      </button>

      {open && (
        <div id={panelId} class="grid gap-5 border-t border-gray-100 p-4 md:grid-cols-2">
          <CreditToggles cardId={userCard.id} credits={card.credits} />
          <div class="space-y-5">
            <EarningRates multipliers={card.multipliers} />
            <Benefits benefits={card.benefits} />
          </div>
        </div>
      )}
    </Panel>
  );
}

function Anniversary({ mmdd }) {
  const { iso, days } = nextAnniversary(mmdd, store.today.value);
  const soon = days <= RENEWAL_SOON_DAYS;
  return (
    <span class={soon ? "font-semibold text-amber-800" : ""}>
      {" · "}Anniversary {formatDate(iso)}{soon && ` (in ${days} ${days === 1 ? "day" : "days"})`}
    </span>
  );
}

function CreditToggles({ cardId, credits }) {
  if (credits.length === 0) return null;

  return (
    <div>
      <h4 class="mb-2 text-sm font-semibold">Statement credits</h4>
      <ul class="space-y-3">
        {credits.map(credit => {
          const hidden = store.hiddenSet.value.has(hiddenKey(cardId, credit.creditId));
          const name = creditName(credit.creditId, cardId);
          return (
            <li key={credit.creditId} class="flex items-start justify-between gap-3">
              <div class={`min-w-0 text-sm ${hidden ? "text-gray-500" : ""}`}>
                <div class="font-medium">{name}</div>
                <div class="text-xs text-gray-600">
                  {formatAmount(credit.amount)} · {formatCadence(credit.cadence)}
                  {credit.periodType === PeriodType.ANNIVERSARY && " · by anniversary"}
                </div>
                {credit.description && (
                  <div class="mt-0.5 text-xs text-gray-600">{credit.description}</div>
                )}
              </div>
              <Switch
                label={`Track ${name}`}
                checked={!hidden}
                onChange={track => store.setHidden(cardId, credit.creditId, !track)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Switch({ label, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={checked ? "Tracked: click to hide" : "Hidden: click to track"}
      onClick={() => onChange(!checked)}
      class={`relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors ${
        checked ? "bg-emerald-600" : "bg-gray-300"
      }`}
    >
      <span
        class={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-4" : ""
        }`}
      />
    </button>
  );
}

function EarningRates({ multipliers }) {
  if (!multipliers?.length) return null;

  return (
    <div>
      <h4 class="mb-2 text-sm font-semibold">Earning rates</h4>
      <ul class="space-y-1 text-sm">
        {multipliers.map(rate => (
          <li key={rate.category} class="flex justify-between gap-3">
            <span class="text-gray-700">{rate.category}</span>
            <span class="shrink-0 font-medium tabular-nums">{rate.multiplier}x</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Benefits({ benefits }) {
  if (!benefits?.length) return null;

  return (
    <div>
      <h4 class="mb-2 text-sm font-semibold">Benefits</h4>
      <ul class="list-disc space-y-1 pl-4 text-sm text-gray-700 marker:text-gray-400">
        {benefits.map(benefit => <li key={benefit}>{benefit}</li>)}
      </ul>
    </div>
  );
}
