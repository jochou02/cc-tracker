import { cardName, creditName, isUrgent, SortMode } from "../lib/credits.js";
import { formatAmount, formatDaysLeft, formatMoney } from "../lib/format.js";
import { store } from "../state/appStore.js";
import { CircleCheck, FilterToggle, LargeTitle, LoadError, Panel, SectionHeader, Segmented } from "./common.jsx";
import { openCredit } from "./CreditDialog.jsx";
import { ChevronRightIcon, NoteIcon } from "./icons.jsx";

const SORT_OPTIONS = [
  { value: SortMode.DEADLINE, label: "Deadline" },
  { value: SortMode.VALUE, label: "Value" },
  { value: SortMode.CARD, label: "Card" },
];

export function ExpiringView() {
  const status = store.status.value;

  return (
    <div class="mx-auto max-w-2xl space-y-6">
      <LargeTitle>Expiring</LargeTitle>
      {status === "error" && <LoadError />}
      {status === "loading" && <ListSkeleton />}
      {status === "ready" && (
        <>
          <Summary />
          <div class="space-y-3">
            <Segmented label="Sort by" options={SORT_OPTIONS} value={store.sort.value} onChange={store.setSort} />
            <Filters />
          </div>
          <CreditGroups />
          <HiddenNote />
        </>
      )}
    </div>
  );
}

function Summary() {
  const { count, total, soonTotal } = store.expiringSummary.value;

  return (
    <Panel class="grid grid-cols-2 divide-x divide-ios-separator">
      <div class="px-4 py-3.5">
        <p class="text-[13px] text-ios-label2">Unused now</p>
        <p class="mt-0.5 text-[28px] font-bold leading-tight tracking-tight tabular-nums">{formatMoney(total)}</p>
        <p class="text-[13px] text-ios-label2">{count} {count === 1 ? "credit" : "credits"}</p>
      </div>
      <div class="px-4 py-3.5">
        <p class="text-[13px] text-ios-label2">Ending in 30 days</p>
        <p class={`mt-0.5 text-[28px] font-bold leading-tight tracking-tight tabular-nums ${soonTotal > 0 ? "text-ios-red" : ""}`}>
          {formatMoney(soonTotal)}
        </p>
        <p class="text-[13px] text-ios-label2">Use these first</p>
      </div>
    </Panel>
  );
}

function Filters() {
  const usedCount = store.usedCount.value;
  const hiddenCount = store.hiddenCount.value;
  if (usedCount === 0 && hiddenCount === 0) return null;

  return (
    <div class="flex flex-wrap gap-2">
      {usedCount > 0 && (
        <FilterToggle pressed={store.showUsed.value} onChange={store.setShowUsed}>
          Show Used ({usedCount})
        </FilterToggle>
      )}
      {hiddenCount > 0 && (
        <FilterToggle pressed={store.showHidden.value} onChange={store.setShowHidden}>
          Show Hidden ({hiddenCount})
        </FilterToggle>
      )}
    </div>
  );
}

function CreditGroups() {
  const groups = store.expiringGroups.value;

  if (groups.length === 0) {
    return (
      <Panel class="px-6 py-10 text-center">
        <p class="font-semibold">You're all caught up</p>
        <p class="mt-1 text-[15px] text-ios-label2">No unused credits are active right now.</p>
      </Panel>
    );
  }

  return groups.map(group => (
    <section key={group.key} aria-label={group.label ?? "Credits"}>
      {group.label && <SectionHeader trailing={group.items.length}>{group.label}</SectionHeader>}
      <Panel>
        <ul>
          {group.items.map(item => <CreditRow key={item.instance.id} item={item} />)}
        </ul>
      </Panel>
    </section>
  ));
}

function CreditRow({ item }) {
  const { instance, entry, used, hidden, daysLeft } = item;
  const name = creditName(instance.creditId, instance.cardId);
  const card = cardName(instance.cardId);
  const urgent = !used && isUrgent(daysLeft);

  return (
    <li class={`group flex items-center gap-3 pl-4 ${hidden ? "opacity-50" : ""}`}>
      <CircleCheck
        checked={used}
        onChange={() => store.toggleUsed(instance)}
        label={`Mark ${name} on ${card} as used`}
        disabled={!store.canEdit.value}
      />
      <button
        type="button"
        onClick={() => openCredit(instance)}
        class="flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-3 text-left group-not-last:border-b group-not-last:border-ios-separator active:bg-black/[0.03]"
      >
        <span class="min-w-0 flex-1">
          <span class={`block leading-snug ${used ? "text-ios-label3 line-through" : ""}`}>
            {name}
            {entry?.note && (
              <span class="ml-1.5 inline-block align-[-2px] text-ios-label3" title={entry.note}>
                <NoteIcon size={14} />
                <span class="sr-only">Has a note</span>
              </span>
            )}
          </span>
          <span class="mt-0.5 block text-[13px] leading-snug text-ios-label2">
            {card}
          </span>
        </span>
        <span class="shrink-0 text-right">
          <span class={`block tabular-nums ${instance.amount > 0 ? "font-semibold" : "text-[13px] text-ios-label2"}`}>
            {instance.amount > 0 ? formatMoney(instance.amount) : formatAmount(0)}
          </span>
          <span class={`block text-[13px] ${urgent ? "font-medium text-ios-red" : "text-ios-label2"}`}>
            {used ? "Used" : formatDaysLeft(daysLeft)}
          </span>
        </span>
        <span class="shrink-0 text-[#c4c4c7]"><ChevronRightIcon size={16} /></span>
      </button>
    </li>
  );
}

function HiddenNote() {
  return (
    <p class="px-4 text-[13px] leading-snug text-ios-label2">
      Hidden credits are left out of your totals and this list. Hide or show credits from a credit's details,
      the Timeline, or the Cards tab.
    </p>
  );
}

function ListSkeleton() {
  return (
    <Panel>
      <ul aria-label="Loading credits">
        {[0, 1, 2, 3, 4].map(index => (
          <li key={index} class="flex animate-pulse items-center gap-3 px-4 py-4">
            <div class="size-6 rounded-full bg-ios-fill" />
            <div class="h-4 flex-1 rounded bg-ios-fill" />
            <div class="h-4 w-12 rounded bg-ios-fill" />
          </li>
        ))}
      </ul>
    </Panel>
  );
}
