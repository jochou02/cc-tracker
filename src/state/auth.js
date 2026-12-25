import { signal } from "@preact/signals";

// A person's key is "<user>.<random>" and arrives in their sign-in link as #key=<key>.
// It's kept in this browser's localStorage, so they sign in once per browser.
const STORAGE_KEY = "cc-tracker:session";
const KEY_PATTERN = /([a-z0-9_]+)\.([A-Za-z0-9_-]{16,})/;

/** Accepts a full sign-in link or a bare key. Returns { user, key } or null. */
export function parseKey(text) {
  const match = String(text ?? "").trim().match(KEY_PATTERN);
  return match ? { user: match[1], key: `${match[1]}.${match[2]}` } : null;
}

function load() {
  try {
    return parseKey(JSON.parse(localStorage.getItem(STORAGE_KEY))?.key);
  } catch {
    return null;
  }
}

export const session = signal(load());

/** Saves a key from a link or pasted text. Returns the session, or null if it doesn't look like a key. */
export function signIn(text) {
  const next = parseKey(text);
  if (!next) return null;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ key: next.key }));
  } catch {
    // Private browsing may refuse storage; the session still lasts for this visit.
  }
  session.value = next;
  return next;
}

export function signOut() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  session.value = null;
}

/** Signs in from a #key=... link, then removes the key from the address bar. */
export function consumeLinkKey() {
  if (!location.hash.includes("key=")) return;
  signIn(location.hash);
  history.replaceState(null, "", location.pathname + location.search);
}
