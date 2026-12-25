import { CARD_DEFINITIONS, PeriodType } from "../data/definitions.js";
import { creditName, creditStatus, CreditStatus, groupCardsByType, hiddenKey } from "../lib/credits.js";
import { formatAmount, formatDate, formatDateRange } from "../lib/format.js";
import { store } from "../state/appStore.js";
import { daysBetween } from "../utils/dates.js";
import { FilterToggle, LargeTitle, LoadError, Panel, SectionHeader } from "./common.jsx";
import { openCredit } from "./CreditDialog.jsx";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, EyeIcon, EyeOffIcon, RepeatIcon } from "./icons.jsx";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MIN_WIDTH_FOR_DATES_PCT = 22;

const STATUS_STYLES = {
  [CreditStatus.USED]: "bg-ios-green text-emerald-900",
  [CreditStatus.ACTIVE]: "bg-ios-blue text-white",
  [CreditStatus.UPCOMING]: "bg-ios-fill text-ios-label2",
  [CreditStatus.MISSED]: "missed-stripes text-ios-red",
};

const LEGEND = [
  { status: CreditStatus.ACTIVE, label: "Available" },
  { status: CreditStatus.USED, label: "Used" },
  { status: CreditStatus.UPCOMING, label: "Upcoming" },
  { status: CreditStatus.MISSED, label: "Missed" },
];

/** Position of a date within the year, as a fraction from 0 to 1. Clamps to the year. */
function yearFraction(iso, year) {
  const total = daysBetween(`${year}-01-01`, `${year + 1}-01-01`);
  const day = daysBetween(`${year}-01-01`, iso);
  return Math.min(Math.max(day, 0), total) / total;
}

/** The end of a period, as a position: the day after its last day, since a period includes that day. */
function endFraction(endISO, year) {
  const total = daysBetween(`${year}-01-01`, `${year + 1}-01-01`);
  return Math.min(daysBetween(`${year}-01-01`, endISO) + 1, total) / total;
}

const pct = fraction => `${(fraction * 100).toFixed(3)}%`;

// The chart's label column (--label): names sit above their bars on phones, beside them on wider screens.

export function TimelineView() {
  const year = store.year.value;
  const today = store.today.value;
  const thisYear = Number(today.slice(0, 4));
  const status = store.status.value;
  const hiddenCount = store.hiddenCount.value;

  return (
    <div class="space-y-4">
      <LargeTitle
        trailing={
          <div class="mb-1 flex items-center">
            <button
              type="button"
              aria-label="Previous year"
              onClick={() => store.setYear(year - 1)}
              class="rounded-full p-1.5 text-ios-blue active:bg-black/5"
            >
              <ChevronLeftIcon size={22} />
            </button>
            {year !== thisYear && (
              <button
                type="button"
                onClick={() => store.setYear(thisYear)}
                class="px-1.5 text-[15px] text-ios-blue"
              >
                Today
              </button>
            )}
            <button
              type="button"
              aria-label="Next year"
              onClick={() => store.setYear(year + 1)}
              class="rounded-full p-1.5 text-ios-blue active:bg-black/5"
            >
              <ChevronRightIcon size={22} />
            </button>
          </div>
        }
      >
        <span class="tabular-nums">{year}</span>
      </LargeTitle>

      {status === "ready" && (
        <div class="flex flex-wrap items-center justify-between gap-2 px-1">
          <Legend />
          {hiddenCount > 0 && (
            <FilterToggle pressed={store.showHidden.value} onChange={store.setShowHidden}>
              Show Hidden ({hiddenCount})
            </FilterToggle>
          )}
        </div>
      )}

      {status === "error" ? <LoadError /> : <Chart year={year} today={today} />}

      <p class="px-4 text-[13px] leading-snug text-ios-label2">
        {store.canEdit.value
          ? "Tap a bar to mark it used or add a note. Hide credits you don't use with the eye button; hidden credits are left out of your totals and the Expiring list."
          : "Tap a bar to see its details."}
      </p>
    </div>
  );
}

function Chart({ year, today }) {
  const isCurrentYear = Number(today.slice(0, 4)) === year;
  const todayPosition = isCurrentYear ? yearFraction(today, year) : null;

  return (
    <div class="relative [--label:0px] sm:[--label:13rem]">
      <div class="sticky top-[calc(3.25rem+env(safe-area-inset-top))] z-20 -mx-4 bg-ios-bg/80 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <MonthHeader year={year} />
      </div>
      <CardGroups year={year} today={today} todayPosition={todayPosition} />
    </div>
  );
}

function MonthHeader({ year }) {
  return (
    <div class="flex h-7 items-center px-4">
      <div class="w-[var(--label)] shrink-0" />
      <div class="relative h-full flex-1">
        {MONTHS.map((month, index) => {
          const mm = String(index + 1).padStart(2, "0");
          return (
            <div
              key={month}
              class="absolute inset-y-0 flex items-center text-[11px] font-medium text-ios-label2"
              style={{ left: pct(yearFraction(`${year}-${mm}-01`, year)) }}
            >
              <span class="pl-0.5 sm:pl-1">{month}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Month lines and the today line behind one bar track. Extends into the row padding so lines join up. */
function TrackLines({ year, todayPosition }) {
  return (
    <div aria-hidden="true" class="pointer-events-none absolute -inset-y-1 inset-x-0">
      {MONTHS.slice(1).map((month, index) => {
        const mm = String(index + 2).padStart(2, "0");
        return (
          <div
            key={month}
            class="absolute inset-y-0 w-px bg-black/[0.06]"
            style={{ left: pct(yearFraction(`${year}-${mm}-01`, year)) }}
          />
        );
      })}
      {todayPosition !== null && (
        <div class="absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-ios-red" style={{ left: pct(todayPosition) }} />
      )}
    </div>
  );
}

function CardGroups({ year, today, todayPosition }) {
  const hiddenSet = store.hiddenSet.value;
  const showHidden = store.showHidden.value;
  const instances = store.yearInstances.value;

  return groupCardsByType(store.user.value.cards).map(group => {
    const cards = group.cards
      .map(card => {
        const rows = new Map();
        for (const instance of instances) {
          if (instance.cardId !== card.id) continue;
          const hidden = hiddenSet.has(hiddenKey(card.id, instance.creditId));
          if (hidden && !showHidden) continue;
          if (!rows.has(instance.creditId)) rows.set(instance.creditId, { hidden, instances: [] });
          rows.get(instance.creditId).instances.push(instance);
        }
        return { id: card.id, rows };
      })
      .filter(card => card.rows.size > 0);

    if (cards.length === 0) return null;

    return (
      <section key={group.type} class="mt-5 first:mt-2" aria-label={group.label}>
        <SectionHeader>{group.label}</SectionHeader>
        <div class="space-y-3">
          {cards.map(card => (
            <Panel key={card.id} class="py-2">
              <h4 class="px-4 pb-1 pt-1 text-[15px] font-semibold">{CARD_DEFINITIONS[card.id].name}</h4>
              {[...card.rows].map(([creditId, row]) => (
                <CreditRow key={creditId} creditId={creditId} row={row} year={year} today={today} todayPosition={todayPosition} />
              ))}
            </Panel>
          ))}
        </div>
      </section>
    );
  });
}

function CreditRow({ creditId, row, year, today, todayPosition }) {
  const { cardId, periodType } = row.instances[0];
  const name = creditName(creditId, cardId);
  const description = row.instances[0].description;
  const anniversary = periodType === PeriodType.ANNIVERSARY
    ? store.user.value.cards.find(card => card.id === cardId)?.anniversaryDate
    : null;

  // The hide button always sits at the label's right edge, however the name wraps.
  const label = (
    <span class="flex min-w-0 items-center gap-2">
      <span class="min-w-0 flex-1" title={description || undefined}>
        <span class="block text-[13px] leading-tight text-black/80">{name}</span>
        {anniversary && (
          <span class="mt-0.5 flex items-center gap-1 text-[11px] font-medium leading-tight text-amber-700">
            <RepeatIcon size={11} />
            Resets {formatDate(`2000-${anniversary}`)}
          </span>
        )}
      </span>
      {store.canEdit.value && <HideButton cardId={cardId} creditId={creditId} name={name} hidden={row.hidden} />}
    </span>
  );

  return (
    <div class={`px-4 py-1 ${row.hidden ? "opacity-50" : ""}`}>
      <div class="mb-1 sm:hidden">{label}</div>
      <div class="flex items-center">
        <div class="hidden w-[var(--label)] shrink-0 pr-3 sm:block">{label}</div>
        <div class="relative h-6 flex-1">
          <TrackLines year={year} todayPosition={todayPosition} />
          {row.instances.map(instance => (
            <Segment key={instance.id} instance={instance} year={year} today={today} name={name} />
          ))}
        </div>
      </div>
    </div>
  );
}

function HideButton({ cardId, creditId, name, hidden }) {
  return (
    <button
      type="button"
      aria-label={`${hidden ? "Show" : "Hide"} ${name}`}
      title={hidden ? "Show this credit" : "Hide this credit"}
      onClick={() => store.setHidden(cardId, creditId, !hidden)}
      class="-my-1 shrink-0 rounded-full p-1 text-ios-label3 active:bg-black/5"
    >
      {hidden ? <EyeIcon size={14} /> : <EyeOffIcon size={14} />}
    </button>
  );
}

function Segment({ instance, year, today, name }) {
  const entry = store.creditState.value[instance.id];
  const loading = store.status.value === "loading";
  const status = creditStatus(instance, today, entry);
  const left = yearFraction(instance.startISO, year);
  const width = endFraction(instance.endISO, year) - left;
  const showDates = instance.periodType === PeriodType.ANNIVERSARY && width * 100 > MIN_WIDTH_FOR_DATES_PCT;
  const range = formatDateRange(instance.startISO, instance.endISO);
  const summary = `${name}, ${formatAmount(instance.amount)}, ${range}, ${status}`;

  return (
    <button
      type="button"
      onClick={() => openCredit(instance)}
      aria-label={`${summary}${entry?.note ? ", has a note" : ""}`}
      title={entry?.note ? `${summary}\nNote: ${entry.note}` : summary}
      disabled={loading}
      class={`absolute inset-y-0 flex items-center justify-center gap-1 overflow-hidden rounded-[6px] transition-opacity active:opacity-70 ${
        loading ? "animate-pulse bg-ios-fill" : STATUS_STYLES[status]
      }`}
      style={{ left: `calc(${pct(left)} + 1px)`, width: `calc(${pct(width)} - 2px)` }}
    >
      {!loading && showDates && (
        <span class="hidden truncate px-1.5 text-[11px] font-medium sm:inline">
          {formatDate(instance.startISO)} – {formatDate(instance.endISO, { withYear: true })}
        </span>
      )}
      {!loading && status === CreditStatus.USED && <CheckIcon size={12} />}
      {!loading && entry?.note && (
        <span aria-hidden="true" class="absolute right-1 top-1 size-1.5 rounded-full bg-current opacity-80" />
      )}
    </button>
  );
}

function Legend() {
  return (
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ios-label2">
      {LEGEND.map(({ status, label }) => (
        <span key={status} class="flex items-center gap-1.5">
          <span class={`inline-block h-2.5 w-4 rounded-[3px] ${STATUS_STYLES[status]}`} />
          {label}
        </span>
      ))}
      <span class="flex items-center gap-1.5">
        <span class="inline-block h-3 w-0.5 rounded-full bg-ios-red" />
        Today
      </span>
    </div>
  );
}
