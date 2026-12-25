import assert from "node:assert/strict";
import { test } from "node:test";
import { parseStateWrite, validateApiKey } from "../src/lib/validate.mjs";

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

test("the API key must match the configured value", () => {
  process.env.API_KEY = "secret";
  assert.equal(validateApiKey({ headers: { "x-api-key": "secret" } }), null);
  assert.equal(validateApiKey({ headers: { "x-api-key": "wrong" } }).statusCode, 403);
  assert.equal(validateApiKey({ headers: {} }).statusCode, 403);
  delete process.env.API_KEY;
  assert.equal(validateApiKey({ headers: { "x-api-key": "secret" } }).statusCode, 403);
});
