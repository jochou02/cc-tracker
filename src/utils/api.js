import { API_BASE_URL, API_KEY } from "./config.js";

/** Returns { creditState: { [instanceId]: { checked, note, dateUsed } }, hiddenCredits: string[] }. */
async function fetchUserState(userId) {
  const res = await fetch(`${API_BASE_URL}/state?user=${encodeURIComponent(userId)}`, {
    headers: { "x-api-key": API_KEY },
  });
  if (!res.ok) throw new Error(`GET /state failed: ${res.status}`);
  return res.json();
}

async function postState(body) {
  const res = await fetch(`${API_BASE_URL}/state`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": API_KEY },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST /state failed: ${res.status}`);
}

export const httpApi = {
  fetchUserState,
  updateCreditState: (user, creditId, entry) => postState({ user, creditId, ...entry }),
  updateHiddenCredits: (user, hiddenCredits) => postState({ user, hiddenCredits }),
};
