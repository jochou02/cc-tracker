import { useState } from "preact/hooks";
import { CARD_DEFINITIONS, PeriodType } from "../data/definitions.js";
import { creditName, groupCardsByType, hiddenKey } from "../lib/credits.js";
import { formatAmount, formatCadence, formatDate, formatMoney, nextAnniversary } from "../lib/format.js";
import { signOut, session } from "../state/auth.js";
import { store } from "../state/appStore.js";
import { LargeTitle, Panel, SectionHeader, Switch } from "./common.jsx";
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
    <div class="mx-auto max-w-2xl space-y-6">
      <LargeTitle
        trailing={
          <button
            type="button"
            onClick={() => setExpanded(new Set(allExpanded ? [] : userCards.map(card => card.id)))}
            class="mb-1.5 text-[17px] text-ios-blue"
          >
            {allExpanded ? "Collapse All" : "Expand All"}
          </button>
        }
      >
        Cards
      </LargeTitle>

      {groupCardsByType(userCards).map(group => (
        <section key={group.type} aria-label={group.label}>
          <SectionHeader>{group.label}</SectionHeader>
          <div class="space-y-3">
            {group.cards.map(card => (
              <CardPanel key={card.id} userCard={card} open={expanded.has(card.id)} onToggle={() => toggle(card.id)} />
            ))}
          </div>
        </section>
      ))}

      <p class="px-4 text-[13px] leading-snug text-ios-label2">
        Turn off a credit to hide it. Hidden credits are left out of your totals and the Expiring list, and
        greyed out on the Timeline when shown.
      </p>

      <SignedInAs />
    </div>
  );
}

function CardPanel({ userCard, open, onToggle }) {
  const card = CARD_DEFINITIONS[userCard.id];
  const panelId = `card-${userCard.id}`;
  const hiddenCount = card.credits.filter(credit =>
    store.hiddenSet.value.has(hiddenKey(userCard.id, credit.creditId))
  ).length;
  const tracked = card.credits.length - hiddenCount;

  return (
    <Panel>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        class="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-black/[0.03]"
      >
        <span class="min-w-0 flex-1">
          <span class="block font-semibold leading-snug">{card.name}</span>
          <span class="mt-0.5 block text-[13px] leading-snug text-ios-label2">
            {card.annualFee > 0 ? `${formatMoney(card.annualFee)}/yr` : "No annual fee"}
            {userCard.anniversaryDate && <Anniversary mmdd={userCard.anniversaryDate} />}
          </span>
        </span>
        <span class="shrink-0 text-[15px] text-ios-label2">
          {hiddenCount > 0 ? `${tracked} of ${card.credits.length}` : card.credits.length}
        </span>
        <span class={`shrink-0 text-[#c4c4c7] transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
          <ChevronDownIcon size={18} />
        </span>
      </button>

      {open && (
        <div id={panelId} class="border-t border-ios-separator">
          <CreditToggles cardId={userCard.id} credits={card.credits} />
          <EarningRates multipliers={card.multipliers} />
          <Benefits benefits={card.benefits} />
        </div>
      )}
    </Panel>
  );
}

function Anniversary({ mmdd }) {
  const { iso, days } = nextAnniversary(mmdd, store.today.value);
  const soon = days <= RENEWAL_SOON_DAYS;
  return (
    <span class={soon ? "font-medium text-ios-orange" : ""}>
      {" · "}Renews {formatDate(iso)}{soon && ` (${days} ${days === 1 ? "day" : "days"})`}
    </span>
  );
}

function SubHeading({ children }) {
  return <h4 class="px-4 pb-1 pt-4 text-[13px] uppercase tracking-wide text-ios-label2">{children}</h4>;
}

function CreditToggles({ cardId, credits }) {
  if (credits.length === 0) return null;

  return (
    <div>
      <SubHeading>Credits</SubHeading>
      <ul>
        {credits.map(credit => {
          const hidden = store.hiddenSet.value.has(hiddenKey(cardId, credit.creditId));
          const name = creditName(credit.creditId, cardId);
          return (
            <li key={credit.creditId} class="group pl-4">
              <div class="flex items-center gap-3 py-2.5 pr-4 group-not-last:border-b group-not-last:border-ios-separator">
                <div class={`min-w-0 flex-1 ${hidden ? "text-ios-label3" : ""}`}>
                  <div class="leading-snug">{name}</div>
                  <div class="mt-0.5 text-[13px] leading-snug text-ios-label2">
                    {formatAmount(credit.amount)} · {formatCadence(credit.cadence)}
                    {credit.periodType === PeriodType.ANNIVERSARY && " · by anniversary"}
                  </div>
                  {credit.description && (
                    <div class="mt-0.5 text-[13px] leading-snug text-ios-label2">{credit.description}</div>
                  )}
                </div>
                <Switch
                  label={`Track ${name}`}
                  disabled={!store.canEdit.value}
                  checked={!hidden}
                  onChange={track => store.setHidden(cardId, credit.creditId, !track)}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function EarningRates({ multipliers }) {
  if (!multipliers?.length) return null;

  return (
    <div>
      <SubHeading>Earning rates</SubHeading>
      <ul>
        {multipliers.map(rate => (
          <li key={rate.category} class="group pl-4">
            <div class="flex justify-between gap-3 py-2.5 pr-4 text-[15px] group-not-last:border-b group-not-last:border-ios-separator">
              <span>{rate.category}</span>
              <span class="shrink-0 text-ios-label2 tabular-nums">{rate.multiplier}x</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Benefits({ benefits }) {
  if (!benefits?.length) return null;

  return (
    <div class="pb-1">
      <SubHeading>Benefits</SubHeading>
      <ul>
        {benefits.map(benefit => (
          <li key={benefit} class="group pl-4">
            <div class="py-2.5 pr-4 text-[15px] leading-snug group-not-last:border-b group-not-last:border-ios-separator">
              {benefit}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SignedInAs() {
  const me = store.users[session.value?.user];
  if (!me) return null;

  return (
    <div class="pt-2 text-center text-[13px] text-ios-label2">
      Signed in as {me.name} ·{" "}
      <button type="button" onClick={signOut} class="text-ios-blue">Sign Out</button>
    </div>
  );
}
