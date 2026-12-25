import { createHash, timingSafeEqual } from "node:crypto";

const INSTANCE_ID = /^[a-z0-9_]+_\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}$/;
const HIDDEN_KEY = /^[a-z0-9_]+:[a-z0-9_]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_NOTE_LENGTH = 2000;
const MAX_HIDDEN_CREDITS = 200;

// Callers that may act for any user: the old shared key, only while ALLOW_LEGACY_KEY is "true".
export const ANY_USER = Symbol("any user");

const sha256 = text => createHash("sha256").update(text).digest();

/**
 * Each person's key is "<user>.<random>". Only SHA-256 hashes are configured, as
 * USER_KEY_HASHES="ue:<hex>,john:<hex>,amy:<hex>". The users listed there are the only valid users.
 */
function keyHashes() {
  const hashes = new Map();
  for (const pair of (process.env.USER_KEY_HASHES ?? "").split(",")) {
    const [user, hex] = pair.split(":").map(part => part?.trim());
    if (user && /^[0-9a-f]{64}$/.test(hex ?? "")) hashes.set(user, Buffer.from(hex, "hex"));
  }
  return hashes;
}

export function validateUserId(userId) {
  return typeof userId === "string" && keyHashes().has(userId);
}

/** Returns the user a request's key belongs to, ANY_USER for the legacy shared key, or null. */
export function authenticate(event) {
  const key = event.headers?.["x-user-key"];
  if (typeof key === "string") {
    const user = key.slice(0, key.indexOf("."));
    const expected = keyHashes().get(user);
    if (expected && timingSafeEqual(sha256(key), expected)) return user;
    return null;
  }

  const legacyKey = process.env.API_KEY;
  if (process.env.ALLOW_LEGACY_KEY === "true" && legacyKey && event.headers?.["x-api-key"] === legacyKey) {
    return ANY_USER;
  }
  return null;
}

/**
 * Validate a POST /state request body. A body updates either one credit entry
 * ({ user, creditId, checked, note?, dateUsed? }) or the hidden list ({ user, hiddenCredits }).
 * Returns { error } or { user, entry: { creditId, value } } or { user, hiddenCredits }.
 */
export function parseStateWrite(rawBody) {
  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return { error: "Invalid JSON" };
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Body must be a JSON object" };
  }
  if (!validateUserId(body.user)) {
    return { error: "Invalid or missing user" };
  }
  return body.hiddenCredits !== undefined ? parseHiddenCredits(body) : parseCreditEntry(body);
}

function parseHiddenCredits({ user, hiddenCredits }) {
  const valid =
    Array.isArray(hiddenCredits) &&
    hiddenCredits.length <= MAX_HIDDEN_CREDITS &&
    hiddenCredits.every(key => typeof key === "string" && HIDDEN_KEY.test(key));
  if (!valid) return { error: "Invalid hiddenCredits" };
  return { user, hiddenCredits: [...new Set(hiddenCredits)] };
}

function parseCreditEntry({ user, creditId, checked, note, dateUsed }) {
  if (typeof creditId !== "string" || !INSTANCE_ID.test(creditId)) {
    return { error: "Invalid or missing creditId" };
  }
  if (typeof checked !== "boolean") {
    return { error: "checked must be a boolean" };
  }
  if (note !== undefined && (typeof note !== "string" || note.length > MAX_NOTE_LENGTH)) {
    return { error: `note must be a string of at most ${MAX_NOTE_LENGTH} characters` };
  }
  if (dateUsed !== undefined && dateUsed !== "" && !(typeof dateUsed === "string" && ISO_DATE.test(dateUsed))) {
    return { error: "dateUsed must be YYYY-MM-DD" };
  }

  // Only store optional fields when non-empty.
  const value = { checked };
  if (note?.trim()) value.note = note.trim();
  if (dateUsed) value.dateUsed = dateUsed;
  return { user, entry: { creditId, value } };
}

/** Standard JSON response helper. */
export function response(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}
