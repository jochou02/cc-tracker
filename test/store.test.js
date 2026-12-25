import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore, View } from "../src/state/store.js";

const USERS = {
  ann: { name: "Ann", cards: [{ id: "amex_gold_personal", anniversaryDate: "03-15" }] },
  bob: { name: "Bob", cards: [{ id: "venture_x", anniversaryDate: "05-11" }] },
};
const NOW = new Date(2026, 10, 5, 12);

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function setup(apiOverrides = {}, storage, me) {
  const notices = [];
  const api = {
    fetchUserState: async () => ({ creditState: {}, hiddenCredits: [] }),
    updateCreditState: async () => {},
    updateHiddenCredits: async () => {},
    ...apiOverrides,
  };
  const store = createStore({
    api, users: USERS, storage, now: () => NOW, ...(me && { me }),
    notify: (message, options) => notices.push({ message, ...options }),
  });
  return { store, api, notices };
}

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

test("a slow response for a previous user can't overwrite the current user", async () => {
  const responses = { ann: deferred(), bob: deferred() };
  const { store } = setup({ fetchUserState: user => responses[user].promise });

  const annLoad = store.load();
  const bobLoad = store.setUser("bob");
  responses.bob.resolve({ creditState: { bobMark: { checked: true } } });
  await bobLoad;
  responses.ann.resolve({ creditState: { annMark: { checked: true } } });
  await annLoad;

  assert.equal(store.userId.value, "bob");
  assert.deepEqual(Object.keys(store.creditState.value), ["bobMark"]);
  assert.equal(store.status.value, "ready");
});

test("a failed load is an error state, not an empty list of marks", async () => {
  const { store } = setup({ fetchUserState: async () => { throw new Error("down"); } });
  const silence = console.error;
  console.error = () => {};
  await store.load();
  console.error = silence;
  assert.equal(store.status.value, "error");
});

test("a failed save reports failure and restores the previous entry", async () => {
  const { store } = setup({ updateCreditState: async () => { throw new Error("down"); } });
  store.creditState.value = { a: { checked: true, note: "old" } };
  const silence = console.error;
  console.error = () => {};
  const saved = await store.saveEntry("a", { checked: false, note: "new" });
  console.error = silence;
  assert.equal(saved, false);
  assert.deepEqual(store.creditState.value.a, { checked: true, note: "old" });
});

test("a failed save doesn't roll back over a newer write", async () => {
  const writes = [deferred(), deferred()];
  let call = 0;
  const { store } = setup({ updateCreditState: () => writes[call++].promise });

  const first = store.saveEntry("a", { checked: true, note: "first" });
  const second = store.saveEntry("a", { checked: true, note: "second" });
  writes[1].resolve();
  await second;
  writes[0].reject(new Error("late failure"));
  const silence = console.error;
  console.error = () => {};
  await first;
  console.error = silence;

  assert.equal(store.creditState.value.a.note, "second");
});

test("a save failing after a user switch can't touch the new user's data", async () => {
  const write = deferred();
  const { store } = setup({ updateCreditState: () => write.promise });

  const saving = store.saveEntry("a", { checked: true });
  await store.setUser("bob");
  store.creditState.value = { b: { checked: true } };
  write.reject(new Error("late failure"));
  const silence = console.error;
  console.error = () => {};
  await saving;
  console.error = silence;

  assert.deepEqual(store.creditState.value, { b: { checked: true } });
});

test("one-click used records today's date, keeps the note, and undo restores the entry", async () => {
  const calls = [];
  const { store, notices } = setup({ updateCreditState: async (user, id, entry) => calls.push(entry) });
  const instance = { id: "a", creditId: "uber" };
  store.creditState.value = { a: { checked: false, note: "keep me" } };

  await store.toggleUsed(instance);
  assert.deepEqual(store.creditState.value.a, { checked: true, note: "keep me", dateUsed: "2026-11-05" });

  await notices[0].action.onClick();
  assert.deepEqual(store.creditState.value.a, { checked: false, note: "keep me" });
  assert.equal(calls.length, 2);
});

test("marking unused clears the date used", async () => {
  const { store } = setup();
  store.creditState.value = { a: { checked: true, dateUsed: "2026-11-01" } };
  await store.toggleUsed({ id: "a", creditId: "uber" });
  assert.deepEqual(store.creditState.value.a, { checked: false });
});

test("hidden-list writes reach the server in order", async () => {
  const gates = [deferred(), deferred()];
  const sent = [];
  let call = 0;
  const { store } = setup({
    updateHiddenCredits: async (user, list) => {
      await gates[call++].promise;
      sent.push(list);
    },
  });

  const first = store.setHidden("c1", "x", true);
  const second = store.setHidden("c1", "y", true);
  gates[0].resolve();
  gates[1].resolve();
  await Promise.all([first, second]);

  assert.deepEqual(sent, [["c1:x"], ["c1:x", "c1:y"]]);
  assert.deepEqual(store.hiddenCredits.value, ["c1:x", "c1:y"]);
});

test("a failed hide reverts only that credit", async () => {
  const { store, notices } = setup({
    updateHiddenCredits: async (user, list) => {
      if (list.includes("c1:bad")) throw new Error("down");
    },
  });
  store.hiddenCredits.value = ["c1:keep"];
  const silence = console.error;
  console.error = () => {};
  const ok = await store.setHidden("c1", "bad", true);
  console.error = silence;
  assert.equal(ok, false);
  assert.deepEqual(store.hiddenCredits.value, ["c1:keep"]);
  assert.equal(notices.at(-1).type, "error");
});

test("the person, view, and sort survive a reload, and bad values fall back", async () => {
  const storage = memoryStorage();
  const { store } = setup({}, storage);
  await store.setUser("bob");
  store.setView(View.CARDS);
  store.setSort("value");

  const reloaded = setup({}, storage).store;
  assert.equal(reloaded.userId.value, "bob");
  assert.equal(reloaded.view.value, View.CARDS);
  assert.equal(reloaded.sort.value, "value");

  const stale = memoryStorage({ "cc-tracker:prefs": '{"userId":"gone","view":"nope","sort":"nope"}' });
  const fresh = setup({}, stale).store;
  assert.equal(fresh.userId.value, "ann");
  assert.equal(fresh.view.value, View.EXPIRING);
  assert.equal(fresh.sort.value, "deadline");
});

test("a background refresh doesn't overwrite a write made while it was in flight", async () => {
  const refreshResponse = deferred();
  let fetches = 0;
  const { store } = setup({
    fetchUserState: () => (fetches++ === 0 ? Promise.resolve({ creditState: {} }) : refreshResponse.promise),
  });
  await store.load();

  const refreshing = store.refresh();
  await store.saveEntry("a", { checked: true });
  refreshResponse.resolve({ creditState: {} });
  await refreshing;

  assert.equal(store.creditState.value.a.checked, true);
});

test("signed in, you start on your own page and can edit only it", async () => {
  const calls = [];
  const { store } = setup({
    updateCreditState: async (user, id) => { calls.push([user, id]); },
    updateHiddenCredits: async user => { calls.push([user, "hidden"]); },
  }, undefined, { value: "bob" });
  await store.load();
  assert.equal(store.userId.value, "bob");
  assert.equal(store.canEdit.value, true);
  assert.equal(await store.saveEntry("x_y_2026-01-01_2026-01-31", { checked: true }), true);

  await store.setUser("ann");
  assert.equal(store.canEdit.value, false);
  assert.equal(await store.saveEntry("x_y_2026-01-01_2026-01-31", { checked: true }), false);
  assert.equal(await store.setHidden("amex_gold_personal", "uber", true), false);
  assert.deepEqual(store.creditState.value, {}, "no optimistic change on someone else's page");
  assert.deepEqual(calls, [["bob", "x_y_2026-01-01_2026-01-31"]]);

  await store.showMine();
  assert.equal(store.userId.value, "bob");
});

test("a rejected key puts the store in an unauthorized state, not an error", async () => {
  const { store } = setup({ fetchUserState: async () => { throw Object.assign(new Error("401"), { status: 401 }); } });
  await store.load();
  assert.equal(store.status.value, "unauthorized");
});
