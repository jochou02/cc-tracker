import { session } from "../state/auth.js";
import { API_BASE_URL } from "./config.js";

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const authHeaders = () => ({ "x-user-key": session.value?.key ?? "" });

/** Returns { creditState: { [instanceId]: { checked, note, dateUsed } }, hiddenCredits: string[] }. */
async function fetchUserState(userId) {
  const res = await fetch(`${API_BASE_URL}/state?user=${encodeURIComponent(userId)}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new ApiError(`GET /state failed: ${res.status}`, res.status);
  return res.json();
}

async function postState(body) {
  const res = await fetch(`${API_BASE_URL}/state`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new ApiError(`POST /state failed: ${res.status}`, res.status);
}

export const httpApi = {
  fetchUserState,
  updateCreditState: (user, creditId, entry) => postState({ user, creditId, ...entry }),
  updateHiddenCredits: (user, hiddenCredits) => postState({ user, hiddenCredits }),
};
