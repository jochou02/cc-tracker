import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CARD_DEFINITIONS, CREDIT_DEFINITIONS, Cadence, CardType, PeriodType } from "../src/data/definitions.js";
import { expandCreditsForUserAndYear as expand } from "../src/utils/creditExpansion.js";

const snapshot = JSON.parse(readFileSync(new URL("./fixtures/instance-ids.json", import.meta.url)));

test("instance IDs match the snapshot: a change here orphans users' saved marks", () => {
  for (const [key, expectedIds] of Object.entries(snapshot)) {
    const [mmdd, year] = key.split("/");
    const user = { cards: Object.keys(CARD_DEFINITIONS).map(id => ({ id, anniversaryDate: mmdd })) };
    assert.deepEqual(expand(user, Number(year)).map(ci => ci.id), expectedIds, key);
  }
});

test("every card definition is internally consistent", () => {
  const cadences = Object.values(Cadence);
  const periodTypes = Object.values(PeriodType);
  const cardTypes = Object.values(CardType);

  for (const [cardId, card] of Object.entries(CARD_DEFINITIONS)) {
    assert.ok(cardTypes.includes(card.type), `${cardId} type`);
    const creditIds = card.credits.map(credit => credit.creditId);
    assert.equal(new Set(creditIds).size, creditIds.length, `${cardId} repeats a credit`);
    for (const credit of card.credits) {
      assert.ok(CREDIT_DEFINITIONS[credit.creditId], `${cardId}: unknown credit ${credit.creditId}`);
      assert.ok(cadences.includes(credit.cadence), `${cardId}/${credit.creditId} cadence`);
      assert.ok(periodTypes.includes(credit.periodType), `${cardId}/${credit.creditId} periodType`);
      assert.ok(credit.amount >= 0, `${cardId}/${credit.creditId} amount`);
    }
  }
});

const cardWith = credit => {
  const id = "__test_card";
  CARD_DEFINITIONS[id] = { credits: [credit] };
  return id;
};
const monthly = { creditId: "uber", cadence: Cadence.MONTHLY, amount: 1, periodType: PeriodType.CALENDAR };

test("a card's opened and closed dates limit its periods", () => {
  const id = cardWith(monthly);
  const instances = expand({ cards: [{ id, openedDate: "2026-02-07", closedDate: "2026-04-15" }] }, 2026);
  assert.deepEqual(instances.map(ci => ci.startISO), ["2026-02-01", "2026-03-01", "2026-04-01"]);
});

test("a credit's validity dates preserve its past periods after it ends", () => {
  const id = cardWith({ ...monthly, validTo: "2026-02-28" });
  assert.equal(expand({ cards: [{ id }] }, 2025).length, 12);
  assert.equal(expand({ cards: [{ id }] }, 2026).length, 2);
  assert.equal(expand({ cards: [{ id }] }, 2027).length, 0);
});

test("anniversary periods stay stable at month ends and on leap days", () => {
  const quarterly = cardWith({ ...monthly, cadence: Cadence.QUARTERLY, periodType: PeriodType.ANNIVERSARY });
  const starts = expand({ cards: [{ id: quarterly, anniversaryDate: "11-30" }] }, 2026).map(ci => ci.startISO);
  assert.deepEqual(starts, ["2025-11-30", "2026-02-28", "2026-05-30", "2026-08-30", "2026-11-30"]);

  const annual = cardWith({ ...monthly, cadence: Cadence.ANNUAL, periodType: PeriodType.ANNIVERSARY });
  const user = { cards: [{ id: annual, anniversaryDate: "02-29" }] };
  const ids = year => expand(user, year).map(ci => ci.id);
  assert.deepEqual(expand(user, 2027).map(ci => ci.startISO), ["2026-02-28", "2027-02-28"]);
  assert.deepEqual(expand(user, 2028).map(ci => ci.startISO), ["2027-02-28", "2028-02-29"]);
  assert.equal(ids(2027)[1], ids(2028)[0], "a period must keep one ID across years");
});

test("amountByMonth changes one month's amount without changing its ID", () => {
  const id = cardWith({ ...monthly, amount: 15, amountByMonth: { 12: 35 } });
  const instances = expand({ cards: [{ id }] }, 2026);
  assert.deepEqual(instances.map(ci => ci.amount), [15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 35]);
  assert.equal(instances[11].id, `${id}_uber_2026-12-01_2026-12-31`);
});

test("every-4-years credits use fixed windows that span the years they cover", () => {
  const id = cardWith({ ...monthly, cadence: Cadence.EVERY_4_YEARS });
  const ranges = year => expand({ cards: [{ id }] }, year).map(ci => `${ci.startISO}/${ci.endISO}`);
  assert.deepEqual(ranges(2024), ["2024-01-01/2027-12-31"]);
  assert.deepEqual(ranges(2027), ["2024-01-01/2027-12-31"]);
  assert.deepEqual(ranges(2028), ["2028-01-01/2031-12-31"]);
});
