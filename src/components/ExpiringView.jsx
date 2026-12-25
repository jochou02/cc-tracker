import { cardName, creditName, isUrgent, SortMode } from "../lib/credits.js";
import { formatAmount, formatDate, formatDaysLeft, formatMoney } from "../lib/format.js";
import { store } from "../state/appStore.js";
import { FilterToggle, LoadError, Panel, Segmented } from "./common.jsx";
import { openCredit } from "./CreditDialog.jsx";
import { EyeIcon, EyeOffIcon, NoteIcon } from "./icons.jsx";

const SORT_OPTIONS = [
  { value: SortMode.DEADLINE, label: "Deadline" },
  { value: SortMode.VALUE, label: "Value" },
  { value: SortMode.CARD, label: "Card" },
];

export function ExpiringView() {
  const status = store.status.value;

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <Summary />
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-600">Sort by</span>
          <Segmented
            label="Sort by"
            options={SORT_OPTIONS}
            value={store.sort.value}
            onChange={store.setSort}
          />
        </div>
      </div>

      {status === "error" && <LoadError />}
      {status === "loading" && <ListSkeleton />}
      {status === "ready" && (
        <>
          <Filters />
          <CreditGroups />
        </>
      )}
    </div>
  );
}

function Summary() {
  const { count, total, soonTotal } = store.expiringSummary.value;
  const ready = store.status.value === "ready";

  return (
    <div>
      <h2 class="text-2xl font-semibold tracking-tight">
        {ready ? `${formatMoney(total)} unused` : "Expiring soon"}
      </h2>
      <p class="mt-0.5 text-sm text-gray-600" aria-hidden={!ready}>
        {ready
          ? `${count} ${count === 1 ? "credit" : "credits"} · ${formatMoney(soonTotal)} ends within 30 days`
          : " "}
      </p>
    </div>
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
          Show used ({usedCount})
        </FilterToggle>
      )}
      {hiddenCount > 0 && (
        <FilterToggle pressed={store.showHidden.value} onChange={store.setShowHidden}>
          Show hidden ({hiddenCount})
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
        <p class="font-medium">You're all caught up</p>
        <p class="mt-1 text-sm text-gray-600">No unused credits are active right now.</p>
      </Panel>
    );
  }

  return groups.map(group => (
    <section key={group.key} aria-label={group.label ?? "Credits"}>
      {group.label && (
        <h3 class="mb-2 text-sm font-semibold text-gray-700">
          {group.label} <span class="font-normal text-gray-500">({group.items.length})</span>
        </h3>
      )}
      <Panel>
        <ul class="divide-y divide-gray-100">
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
    <li class={`flex items-center gap-1 pr-1 sm:pr-2 ${hidden ? "opacity-60" : ""}`}>
      <label class="flex shrink-0 items-center self-stretch py-3 pl-3 pr-2 sm:pl-4">
        <input
          type="checkbox"
          checked={used}
          onChange={() => store.toggleUsed(instance)}
          aria-label={`Mark ${name} on ${card} as used`}
          class="size-5 accent-emerald-600"
        />
      </label>

      <button
        type="button"
        onClick={() => openCredit(instance)}
        class="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-3 pr-1 text-left hover:bg-gray-50"
      >
        <span class="min-w-0 flex-1">
          <span class={`flex items-center gap-1.5 font-medium ${used ? "text-gray-500 line-through" : ""}`}>
            <span class="truncate">{name}</span>
            {entry?.note && (
              <span class="shrink-0 text-gray-500" title={entry.note}>
                <NoteIcon size={14} />
                <span class="sr-only">Has a note</span>
              </span>
            )}
          </span>
          <span class="block truncate text-xs text-gray-600">
            {card}
            <span class="hidden sm:inline"> · ends {formatDate(instance.endISO, { withYear: daysLeft > 300 })}</span>
          </span>
        </span>
        <span class="shrink-0 text-right">
          <span class={`block ${instance.amount > 0 ? "font-semibold tabular-nums" : "text-xs text-gray-600"}`}>
            {formatAmount(instance.amount)}
          </span>
          <span class={`block text-xs ${urgent ? "font-semibold text-rose-700" : "text-gray-600"}`}>
            {used ? "Used" : formatDaysLeft(daysLeft)}
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => store.setHidden(instance.cardId, instance.creditId, !hidden)}
        aria-label={`${hidden ? "Show" : "Hide"} ${name} on ${card}`}
        title={hidden ? "Show this credit" : "Hide this credit"}
        class="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
      >
        {hidden ? <EyeIcon /> : <EyeOffIcon />}
      </button>
    </li>
  );
}

function ListSkeleton() {
  return (
    <Panel>
      <ul aria-label="Loading credits" class="divide-y divide-gray-100">
        {[0, 1, 2, 3, 4].map(index => (
          <li key={index} class="flex animate-pulse items-center gap-3 px-4 py-4">
            <div class="size-5 rounded bg-gray-200" />
            <div class="h-4 flex-1 rounded bg-gray-200" />
            <div class="h-4 w-12 rounded bg-gray-200" />
          </li>
        ))}
      </ul>
    </Panel>
  );
}
