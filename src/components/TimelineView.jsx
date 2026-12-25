import { useLayoutEffect, useRef } from "preact/hooks";
import { CARD_DEFINITIONS, PeriodType } from "../data/definitions.js";
import { creditName, creditStatus, CreditStatus, groupCardsByType, hiddenKey } from "../lib/credits.js";
import { formatAmount, formatDate, formatDateRange } from "../lib/format.js";
import { store } from "../state/appStore.js";
import { daysBetween } from "../utils/dates.js";
import { FilterToggle, LoadError, Panel } from "./common.jsx";
import { openCredit } from "./CreditDialog.jsx";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, EyeIcon } from "./icons.jsx";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MIN_WIDTH_FOR_DATES_PCT = 16;

const STATUS_STYLES = {
  [CreditStatus.USED]: "bg-emerald-600 text-white hover:bg-emerald-700",
  [CreditStatus.ACTIVE]: "bg-blue-600 text-white hover:bg-blue-700",
  [CreditStatus.UPCOMING]: "bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200 hover:bg-blue-100",
  [CreditStatus.MISSED]: "missed-stripes text-rose-900 ring-1 ring-inset ring-rose-300 hover:brightness-95",
};

const LEGEND = [
  { status: CreditStatus.ACTIVE, label: "Available now" },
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

export function TimelineView() {
  const year = store.year.value;
  const today = store.today.value;
  const isCurrentYear = Number(today.slice(0, 4)) === year;
  const status = store.status.value;
  const hiddenCount = store.hiddenCount.value;

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous year"
            onClick={() => store.setYear(year - 1)}
            class="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100"
          >
            <ChevronLeftIcon size={20} />
          </button>
          <h2 class="min-w-[4ch] text-center text-2xl font-semibold tabular-nums tracking-tight">{year}</h2>
          <button
            type="button"
            aria-label="Next year"
            onClick={() => store.setYear(year + 1)}
            class="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100"
          >
            <ChevronRightIcon size={20} />
          </button>
          {!isCurrentYear && (
            <button
              type="button"
              onClick={() => store.setYear(Number(today.slice(0, 4)))}
              class="ml-2 rounded-lg px-2 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Back to today
            </button>
          )}
        </div>
        {hiddenCount > 0 && status === "ready" && (
          <FilterToggle pressed={store.showHidden.value} onChange={store.setShowHidden}>
            Show hidden ({hiddenCount})
          </FilterToggle>
        )}
      </div>

      {status === "error" ? <LoadError /> : <TimelineChart year={year} today={today} />}
    </div>
  );
}

function TimelineChart({ year, today }) {
  const scrollRef = useRef(null);
  const isCurrentYear = Number(today.slice(0, 4)) === year;
  const todayPosition = isCurrentYear ? yearFraction(today, year) : null;

  // On narrow screens, start with today in view. Only when the year changes, so that
  // saving a credit never moves the chart.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const label = scroller.querySelector("[data-timeline-label]");
    const labelWidth = label?.offsetWidth ?? 0;
    const trackWidth = scroller.scrollWidth - labelWidth;
    const barsVisible = scroller.clientWidth - labelWidth;
    scroller.scrollLeft = todayPosition === null ? 0 : todayPosition * trackWidth - barsVisible / 2;
  }, [year]);

  return (
    <Panel class="overflow-hidden">
      <div ref={scrollRef} class="overflow-x-auto">
        <div class="relative min-w-[720px] pb-3 [--label:8rem] sm:[--label:11rem]">
          <MonthLines year={year} />
          {todayPosition !== null && <TodayLine position={todayPosition} />}
          <MonthHeader year={year} />
          <CardRows year={year} today={today} />
        </div>
      </div>
      <Legend />
    </Panel>
  );
}

const trackPosition = fraction => `calc(var(--label) + (100% - var(--label) - 0.75rem) * ${fraction})`;

function MonthLines({ year }) {
  return (
    <div aria-hidden="true" class="pointer-events-none absolute inset-0">
      {MONTHS.map((month, index) => {
        const mm = String(index + 1).padStart(2, "0");
        return (
          <div
            key={month}
            class="absolute inset-y-0 w-px bg-gray-100"
            style={{ left: trackPosition(yearFraction(`${year}-${mm}-01`, year)) }}
          />
        );
      })}
    </div>
  );
}

function TodayLine({ position }) {
  return (
    <div
      aria-hidden="true"
      class="pointer-events-none absolute bottom-0 top-9 z-[15] w-0.5 bg-rose-600"
      style={{ left: trackPosition(position) }}
    />
  );
}

function MonthHeader({ year }) {
  return (
    <div class="flex">
      <div data-timeline-label class="sticky left-0 z-20 w-[var(--label)] shrink-0 bg-white" />
      <div class="relative mr-3 h-9 flex-1">
        {MONTHS.map((month, index) => {
          const mm = String(index + 1).padStart(2, "0");
          return (
            <div
              key={month}
              class="absolute inset-y-0 flex items-center pl-1.5 text-xs font-medium text-gray-600"
              style={{ left: pct(yearFraction(`${year}-${mm}-01`, year)) }}
            >
              {month}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CardRows({ year, today }) {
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
      <div key={group.type}>
        <StickyHeading class="pt-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
          {group.label}
        </StickyHeading>
        {cards.map(card => (
          <div key={card.id}>
            <StickyHeading class="pb-0.5 pt-2.5 text-sm font-semibold">
              {CARD_DEFINITIONS[card.id].name}
            </StickyHeading>
            {[...card.rows].map(([creditId, row]) => (
              <CreditRow
                key={creditId}
                creditId={creditId}
                row={row}
                year={year}
                today={today}
              />
            ))}
          </div>
        ))}
      </div>
    );
  });
}

function StickyHeading({ class: className, children }) {
  return (
    <div class={`sticky left-0 z-20 w-fit max-w-[calc(100vw-3rem)] bg-white pl-3 pr-2 sm:pl-4 ${className}`}>
      {children}
    </div>
  );
}

function CreditRow({ creditId, row, year, today }) {
  const { periodType, cardId } = row.instances[0];
  const name = creditName(creditId, cardId);
  const isAnniversary = periodType === PeriodType.ANNIVERSARY;
  const description = row.instances[0].description;

  return (
    <div class={`flex items-center ${row.hidden ? "opacity-50" : ""}`}>
      <div class="sticky left-0 z-20 flex h-9 w-[var(--label)] shrink-0 items-center gap-1 bg-white pl-3 pr-2 sm:pl-4">
        <span class="truncate text-xs text-gray-700" title={description ? `${name}: ${description}` : name}>
          {name}
        </span>
        {isAnniversary && (
          <span
            class="hidden shrink-0 rounded bg-amber-100 px-1 text-[10px] font-semibold text-amber-900 sm:block"
            title="Resets on the card's anniversary"
          >
            Anniv
          </span>
        )}
        {row.hidden && (
          <button
            type="button"
            aria-label={`Show ${name}`}
            title="Show this credit"
            onClick={() => store.setHidden(cardId, creditId, false)}
            class="shrink-0 rounded p-0.5 text-gray-600 hover:bg-gray-100"
          >
            <EyeIcon size={14} />
          </button>
        )}
      </div>
      <div class="relative mr-3 h-9 flex-1">
        {row.instances.map(instance => (
          <Segment key={instance.id} instance={instance} year={year} today={today} name={name} />
        ))}
      </div>
    </div>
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
      class={`absolute top-1/2 z-10 flex h-7 -translate-y-1/2 items-center justify-center gap-1 overflow-hidden rounded-md transition-colors focus-visible:z-[16] ${
        loading ? "animate-pulse bg-gray-200" : STATUS_STYLES[status]
      }`}
      style={{
        left: `calc(${pct(left)} + 1px)`,
        width: `calc(${pct(width)} - 2px)`,
      }}
    >
      {!loading && showDates && (
        <span class="truncate px-1 text-[11px] font-medium">
          {formatDate(instance.startISO, { withYear: true })} – {formatDate(instance.endISO, { withYear: true })}
        </span>
      )}
      {!loading && status === CreditStatus.USED && <CheckIcon size={13} />}
      {!loading && entry?.note && (
        <span aria-hidden="true" class="absolute right-1 top-1 size-1.5 rounded-full bg-current" />
      )}
    </button>
  );
}

function Legend() {
  return (
    <div class="flex flex-wrap gap-x-4 gap-y-1 border-t border-gray-100 px-3 py-2.5 text-xs text-gray-600 sm:px-4">
      {LEGEND.map(({ status, label }) => (
        <span key={status} class="flex items-center gap-1.5">
          <span class={`inline-block size-3 rounded ${STATUS_STYLES[status]}`} />
          {label}
        </span>
      ))}
      <span class="flex items-center gap-1.5">
        <span class="inline-block h-3 w-0.5 bg-rose-600" />
        Today
      </span>
    </div>
  );
}
