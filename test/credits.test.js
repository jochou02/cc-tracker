import assert from "node:assert/strict";
import { test } from "node:test";
import {
  arrangeExpiring, creditStatus, CreditStatus, expiringItems, hiddenKey, isActiveOn, SortMode, summarizeExpiring,
} from "../src/lib/credits.js";
import { nextAnniversary } from "../src/lib/format.js";
import { localISODate } from "../src/utils/dates.js";

const instance = (cardId, creditId, amount, startISO, endISO) => ({
  id: `${cardId}_${creditId}_${startISO}_${endISO}`, cardId, creditId, amount, startISO, endISO,
});

const october = instance("amex_gold_personal", "uber", 10, "2026-10-01", "2026-10-31");
const november = instance("amex_gold_personal", "uber", 10, "2026-11-01", "2026-11-30");

test("a credit stays active through its whole last day, with no gap before the next period", () => {
  assert.equal(isActiveOn(october, "2026-10-31"), true);
  assert.equal(isActiveOn(november, "2026-10-31"), false);
  assert.equal(isActiveOn(october, "2026-11-01"), false);
  assert.equal(isActiveOn(november, "2026-11-01"), true);
});

test("today is the viewer's local date, not the UTC date", () => {
  // 11:30pm on Oct 31 in the viewer's zone, whatever that zone is.
  assert.equal(localISODate(new Date(2026, 9, 31, 23, 30)), "2026-10-31");
});

test("status covers each state, and a used mark wins over dates", () => {
  assert.equal(creditStatus(october, "2026-10-15", undefined), CreditStatus.ACTIVE);
  assert.equal(creditStatus(october, "2026-09-30", undefined), CreditStatus.UPCOMING);
  assert.equal(creditStatus(october, "2026-11-01", undefined), CreditStatus.MISSED);
  assert.equal(creditStatus(october, "2026-11-01", { checked: true }), CreditStatus.USED);
  assert.equal(creditStatus(october, "2026-11-01", { checked: false }), CreditStatus.MISSED);
});

const today = "2026-11-05";
const soon = instance("amex_gold_personal", "uber", 10, "2026-11-01", "2026-11-08");
const month = instance("venture_x", "travel", 300, "2026-05-11", "2026-11-30");
const later = instance("bilt_palladium", "hotel", 200, "2026-07-01", "2027-03-01");
const free = instance("world_of_hyatt", "free_night", 0, "2026-06-25", "2027-06-24");
const items = (overrides = {}) => expiringItems({
  instances: [later, free, month, soon, october],
  creditState: {},
  hidden: new Set(),
  today,
  showUsed: false,
  showHidden: false,
  ...overrides,
});

test("the list holds only active credits, and filters used and hidden unless asked", () => {
  assert.equal(items().length, 4);
  const creditState = { [soon.id]: { checked: true } };
  assert.equal(items({ creditState }).length, 3);
  assert.equal(items({ creditState, showUsed: true }).length, 4);
  const hidden = new Set([hiddenKey(month.cardId, month.creditId)]);
  assert.equal(items({ hidden }).length, 3);
  assert.equal(items({ hidden, showHidden: true }).length, 4);
});

test("deadline sort groups by urgency, soonest first", () => {
  const groups = arrangeExpiring(items(), SortMode.DEADLINE);
  assert.deepEqual(groups.map(group => group.key), ["week", "month", "later"]);
  assert.equal(groups[0].items[0].instance, soon);
  assert.equal(groups[1].items[0].instance, month);
  assert.deepEqual(groups[2].items.map(item => item.instance), [later, free]);
});

test("value sort is a flat list, highest first, with no-cash credits last", () => {
  const [group, ...rest] = arrangeExpiring(items(), SortMode.VALUE);
  assert.equal(rest.length, 0);
  assert.deepEqual(group.items.map(item => item.instance.amount), [300, 200, 10, 0]);
});

test("card sort groups by card name", () => {
  const groups = arrangeExpiring(items(), SortMode.CARD);
  const labels = groups.map(group => group.label);
  assert.deepEqual(labels, [...labels].sort((a, b) => a.localeCompare(b)));
  assert.equal(groups.length, 4);
});

test("used credits sort below unused ones in their group", () => {
  const creditState = { [soon.id]: { checked: true } };
  const [group] = arrangeExpiring(items({ creditState, showUsed: true }), SortMode.VALUE);
  assert.equal(group.items.at(-1).instance, soon);
});

test("the summary excludes used and hidden credits", () => {
  assert.deepEqual(summarizeExpiring(items()), { count: 4, total: 510, soonTotal: 310 });
  const creditState = { [month.id]: { checked: true } };
  const hidden = new Set([hiddenKey(later.cardId, later.creditId)]);
  const filtered = items({ creditState, hidden, showUsed: true, showHidden: true });
  assert.deepEqual(summarizeExpiring(filtered), { count: 2, total: 10, soonTotal: 10 });
});

test("the next anniversary rolls to next year once passed", () => {
  assert.deepEqual(nextAnniversary("11-26", today), { iso: "2026-11-26", days: 21 });
  assert.deepEqual(nextAnniversary("11-05", today), { iso: "2026-11-05", days: 0 });
  assert.equal(nextAnniversary("02-07", today).iso, "2027-02-07");
});

test("a card can name a shared credit its own way", async () => {
  const { creditName } = await import("../src/lib/credits.js");
  assert.equal(creditName("free_night", "marriot_boundless"), "Free Night (up to 35k)");
  assert.equal(creditName("free_night", "hilton_surpass"), "Free Night ($15k spend)");
  assert.equal(creditName("uber", "amex_plat_personal"), "Uber Credit");
  assert.equal(creditName("free_night", "unknown_card"), "Free Night Award");
});

test("sign-in accepts a full link or a bare key, and nothing else", async () => {
  globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
  const { parseKey } = await import("../src/state/auth.js");
  assert.deepEqual(parseKey("https://cc.jchou.me/#key=john.AbCdEfGhIjKlMnOpQrSt"), { user: "john", key: "john.AbCdEfGhIjKlMnOpQrSt" });
  assert.deepEqual(parseKey("  amy.AbCdEfGhIjKl-_OpQrSt "), { user: "amy", key: "amy.AbCdEfGhIjKl-_OpQrSt" });
  assert.equal(parseKey("john.short"), null);
  assert.equal(parseKey("hello"), null);
});
