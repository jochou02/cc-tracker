import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { ANY_USER, authenticate, parseStateWrite } from "../src/lib/validate.mjs";

const KEYS = { john: "john.johns-secret-key-123", amy: "amy.amys-secret-key-4567" };
const hash = key => createHash("sha256").update(key).digest("hex");
process.env.USER_KEY_HASHES = Object.entries(KEYS).map(([user, key]) => `${user}:${hash(key)}`).join(",");

const ID = "amex_gold_personal_uber_2026-11-01_2026-11-30";
const parse = body => parseStateWrite(JSON.stringify(body));

test("rejects bodies that aren't JSON objects, including a literal null", () => {
  for (const raw of [undefined, "not json", "null", "[]", "3"]) {
    assert.ok(parseStateWrite(raw).error, String(raw));
  }
});

test("rejects unknown users", () => {
  assert.ok(parse({ user: "mallory", creditId: ID, checked: true }).error);
});

test("accepts a credit entry, trimming and dropping empty optional fields", () => {
  assert.deepEqual(parse({ user: "john", creditId: ID, checked: true, note: "  hi ", dateUsed: "2026-11-05" }), {
    user: "john",
    entry: { creditId: ID, value: { checked: true, note: "hi", dateUsed: "2026-11-05" } },
  });
  assert.deepEqual(parse({ user: "john", creditId: ID, checked: false, note: "  ", dateUsed: "" }).entry.value, {
    checked: false,
  });
});

test("rejects malformed credit entries", () => {
  const base = { user: "john", creditId: ID, checked: true };
  assert.ok(parse({ ...base, creditId: "../../etc" }).error);
  assert.ok(parse({ ...base, creditId: undefined }).error);
  assert.ok(parse({ ...base, checked: "yes" }).error);
  assert.ok(parse({ ...base, note: 5 }).error);
  assert.ok(parse({ ...base, note: "x".repeat(2001) }).error);
  assert.ok(parse({ ...base, dateUsed: "11/05/2026" }).error);
});

test("accepts a hidden list, removing duplicates, and allows clearing it", () => {
  assert.deepEqual(parse({ user: "john", hiddenCredits: ["venture_x:travel", "venture_x:travel"] }), {
    user: "john",
    hiddenCredits: ["venture_x:travel"],
  });
  assert.deepEqual(parse({ user: "john", hiddenCredits: [] }), { user: "john", hiddenCredits: [] });
});

test("rejects malformed hidden lists", () => {
  assert.ok(parse({ user: "john", hiddenCredits: "venture_x:travel" }).error);
  assert.ok(parse({ user: "john", hiddenCredits: ["no-colon"] }).error);
  assert.ok(parse({ user: "john", hiddenCredits: Array(201).fill("a:b") }).error);
});

test("a person's key identifies them; wrong, missing or borrowed keys don't", () => {
  const as = key => authenticate({ headers: { "x-user-key": key } });
  assert.equal(as(KEYS.john), "john");
  assert.equal(as(KEYS.amy), "amy");
  assert.equal(as("john.wrong"), null);
  assert.equal(as(`amy.${KEYS.john.slice(5)}`), null, "John's secret under Amy's name");
  assert.equal(as("nobody.x"), null);
  assert.equal(authenticate({ headers: {} }), null);
});

test("the old shared key works only while explicitly allowed", () => {
  process.env.API_KEY = "shared";
  const legacy = { headers: { "x-api-key": "shared" } };
  assert.equal(authenticate(legacy), null);
  process.env.ALLOW_LEGACY_KEY = "true";
  assert.equal(authenticate(legacy), ANY_USER);
  assert.equal(authenticate({ headers: { "x-api-key": "wrong" } }), null);
  process.env.ALLOW_LEGACY_KEY = "false";
  assert.equal(authenticate(legacy), null);
  delete process.env.API_KEY;
  delete process.env.ALLOW_LEGACY_KEY;
});

test("only users with a configured key are valid", () => {
  assert.ok(parse({ user: "ue", creditId: ID, checked: true }).error, "ue has no key in this test");
});
