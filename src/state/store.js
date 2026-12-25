import { batch, computed, signal } from "@preact/signals";
import { arrangeExpiring, creditName, expiringItems, hiddenKey, SortMode, summarizeExpiring } from "../lib/credits.js";
import { expandCreditsForUserAndYear } from "../utils/creditExpansion.js";
import { localISODate } from "../utils/dates.js";

export const View = Object.freeze({
  EXPIRING: "expiring",
  TIMELINE: "timeline",
  CARDS: "cards",
});

const PREFS_KEY = "cc-tracker:prefs";

/**
 * Dependencies are passed in so races and rollbacks can be tested without a browser.
 * `me` holds the signed-in person's ID (or null). Everyone may view any page, but only edit their own.
 * @param {{ api: object, users: object, notify: Function, storage?: Storage, now?: () => Date, me?: { value: string|null } }} deps
 */
export function createStore({ api, users, notify, storage, now = () => new Date(), me = signal(null) }) {
  const prefs = readPrefs(storage);
  const userIds = Object.keys(users);
  if (userIds.length === 0) throw new Error("No users defined");

  const startUser = users[me.value] ? me.value : users[prefs.userId] ? prefs.userId : userIds[0];
  const userId = signal(startUser);
  const today = signal(localISODate(now()));
  const year = signal(Number(today.value.slice(0, 4)));
  const view = signal(Object.values(View).includes(prefs.view) ? prefs.view : View.EXPIRING);
  const sort = signal(Object.values(SortMode).includes(prefs.sort) ? prefs.sort : SortMode.DEADLINE);
  const showUsed = signal(prefs.showUsed === true);
  const showHidden = signal(false);

  const status = signal("loading"); // "loading" | "ready" | "error" | "unauthorized"
  const creditState = signal({});
  const hiddenCredits = signal([]);

  const hiddenSet = computed(() => new Set(hiddenCredits.value));
  // With nobody signed in (tests, or before sign-in), editing isn't restricted here; the server still checks.
  const canEdit = computed(() => !me.value || me.value === userId.value);
  const user = computed(() => users[userId.value]);
  const yearInstances = computed(() => expandCreditsForUserAndYear(user.value, year.value));

  // The expiring list follows today's date, whichever year the timeline is showing.
  const currentInstances = computed(() =>
    expandCreditsForUserAndYear(user.value, Number(today.value.slice(0, 4)))
  );

  const expiring = computed(() =>
    expiringItems({
      instances: currentInstances.value,
      creditState: creditState.value,
      hidden: hiddenSet.value,
      today: today.value,
      showUsed: showUsed.value,
      showHidden: showHidden.value,
    })
  );
  const expiringGroups = computed(() => arrangeExpiring(expiring.value, sort.value));
  const expiringSummary = computed(() => summarizeExpiring(expiring.value));

  // Counted without the show-used and show-hidden filters, so the toggles keep accurate labels.
  const allActive = computed(() =>
    expiringItems({
      instances: currentInstances.value,
      creditState: creditState.value,
      hidden: hiddenSet.value,
      today: today.value,
      showUsed: true,
      showHidden: true,
    })
  );
  const usedCount = computed(() => allActive.value.filter(item => item.used && !item.hidden).length);
  const hiddenCount = computed(() => hiddenCredits.value.length);

  let latestLoad = 0;
  let pendingWrites = 0;
  let writesStarted = 0;
  const latestEntryWrite = new Map();
  let hiddenWriteChain = Promise.resolve();

  function persistPrefs() {
    try {
      storage?.setItem(PREFS_KEY, JSON.stringify({
        userId: userId.value,
        view: view.value,
        sort: sort.value,
        showUsed: showUsed.value,
      }));
    } catch {
      // Preferences are a convenience: private browsing may refuse them.
    }
  }

  function applyServerState(response) {
    batch(() => {
      creditState.value = response?.creditState ?? {};
      hiddenCredits.value = response?.hiddenCredits ?? [];
    });
  }

  async function load() {
    const request = ++latestLoad;
    const requestedUser = userId.value;
    status.value = "loading";

    try {
      const response = await api.fetchUserState(requestedUser);
      if (request !== latestLoad) return; // A newer load superseded this one.
      batch(() => {
        applyServerState(response);
        status.value = "ready";
      });
    } catch (error) {
      if (request !== latestLoad) return;
      console.error("Failed to load user state", error);
      // Stay in an explicit error state: showing empty marks would look like nothing was used.
      status.value = error?.status === 401 ? "unauthorized" : "error";
    }
  }

  /** Picks up date rollovers and changes from other devices when the tab regains focus. */
  async function refresh() {
    today.value = localISODate(now());
    if (status.value !== "ready" || pendingWrites > 0) return;

    const request = ++latestLoad;
    const writesAtStart = writesStarted;
    try {
      const response = await api.fetchUserState(userId.value);
      if (request === latestLoad && writesAtStart === writesStarted) {
        applyServerState(response);
      }
    } catch (error) {
      console.warn("Background refresh failed", error);
    }
  }

  function setUser(id) {
    if (!users[id] || id === userId.value) return;
    batch(() => {
      userId.value = id;
      creditState.value = {};
      hiddenCredits.value = [];
      showHidden.value = false;
    });
    persistPrefs();
    return load();
  }

  function setPref(target, value) {
    target.value = value;
    persistPrefs();
  }

  /** After signing in: show the person's own page. */
  function showMine() {
    if (!users[me.value]) return load();
    if (userId.value === me.value) return load();
    return setUser(me.value);
  }

  /** Optimistic write. Resolves to whether it saved; on failure the previous entry is restored. */
  async function saveEntry(instanceId, { checked, note = "", dateUsed = "" }) {
    if (!canEdit.value) return false;
    const writeUser = userId.value;
    const writeKey = `${writeUser}/${instanceId}`;
    const writeNumber = (latestEntryWrite.get(writeKey) ?? 0) + 1;
    latestEntryWrite.set(writeKey, writeNumber);

    const previous = creditState.value[instanceId];
    const next = { checked };
    if (note.trim()) next.note = note.trim();
    if (dateUsed.trim()) next.dateUsed = dateUsed.trim();

    creditState.value = { ...creditState.value, [instanceId]: next };
    pendingWrites += 1;
    writesStarted += 1;

    try {
      await api.updateCreditState(writeUser, instanceId, next);
      return true;
    } catch (error) {
      console.error("Failed to save credit", error);
      // Only roll back if this is still the newest write for the same user's data.
      if (writeUser === userId.value && latestEntryWrite.get(writeKey) === writeNumber) {
        const reverted = { ...creditState.value };
        if (previous) reverted[instanceId] = previous;
        else delete reverted[instanceId];
        creditState.value = reverted;
      }
      return false;
    } finally {
      pendingWrites -= 1;
    }
  }

  /** One-click used/unused, keeping any note and offering an undo. */
  async function toggleUsed(instance) {
    if (!canEdit.value) return false;
    const previous = creditState.value[instance.id];
    const checked = !previous?.checked;
    const name = creditName(instance.creditId, instance.cardId);
    const fields = {
      checked,
      note: previous?.note ?? "",
      dateUsed: checked ? (previous?.dateUsed ?? today.value) : "",
    };

    const saved = await saveEntry(instance.id, fields);
    if (saved) {
      notify(`${name} marked ${checked ? "used" : "unused"}`, {
        action: {
          label: "Undo",
          onClick: () => saveEntry(instance.id, previous ?? { checked: false }).then(ok => {
            if (!ok) notify("Couldn't undo. Check your connection.", { type: "error" });
          }),
        },
      });
    } else {
      notify(`Couldn't save ${name}`, {
        type: "error",
        action: { label: "Retry", onClick: () => toggleUsed(instance) },
      });
    }
    return saved;
  }

  async function setHidden(cardId, creditId, hide) {
    if (!canEdit.value) return false;
    const writeUser = userId.value;
    const key = hiddenKey(cardId, creditId);
    const name = creditName(creditId, cardId);
    const without = hiddenCredits.value.filter(existing => existing !== key);
    const next = hide ? [...without, key] : without;

    hiddenCredits.value = next;
    pendingWrites += 1;
    writesStarted += 1;

    // Each write replaces the whole list, so they must reach the server in order.
    const write = hiddenWriteChain.then(() => api.updateHiddenCredits(writeUser, next));
    hiddenWriteChain = write.catch(() => {});

    try {
      await write;
      notify(`${name} ${hide ? "hidden" : "shown"}`, {
        action: { label: "Undo", onClick: () => setHidden(cardId, creditId, !hide) },
      });
      return true;
    } catch (error) {
      console.error("Failed to save hidden credits", error);
      if (writeUser === userId.value) {
        const current = hiddenCredits.value.filter(existing => existing !== key);
        hiddenCredits.value = hide ? current : [...current, key];
      }
      notify(`Couldn't ${hide ? "hide" : "show"} ${name}`, { type: "error" });
      return false;
    } finally {
      pendingWrites -= 1;
    }
  }

  return {
    // State
    users, userId, user, year, today, view, sort, showUsed, showHidden, status, me, canEdit,
    creditState, hiddenCredits, hiddenSet, hiddenCount, usedCount,
    yearInstances, expiring, expiringGroups, expiringSummary,
    // Actions
    load,
    refresh,
    setUser,
    showMine,
    setYear: value => { year.value = value; },
    setView: value => setPref(view, value),
    setSort: value => setPref(sort, value),
    setShowUsed: value => setPref(showUsed, value),
    setShowHidden: value => { showHidden.value = value; },
    saveEntry,
    toggleUsed,
    setHidden,
  };
}

function readPrefs(storage) {
  try {
    return JSON.parse(storage?.getItem(PREFS_KEY)) ?? {};
  } catch {
    return {};
  }
}
