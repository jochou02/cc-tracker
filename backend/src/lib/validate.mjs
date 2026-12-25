const ALLOWED_USERS = new Set(["ue", "john", "amy"]);

const INSTANCE_ID = /^[a-z0-9_]+_\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}$/;
const HIDDEN_KEY = /^[a-z0-9_]+:[a-z0-9_]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_NOTE_LENGTH = 2000;
const MAX_HIDDEN_CREDITS = 200;

export function validateUserId(userId) {
  return typeof userId === "string" && ALLOWED_USERS.has(userId);
}

/** Validate the x-api-key header. Returns an error response or null if valid. */
export function validateApiKey(event) {
  const expected = process.env.API_KEY;
  const key = event.headers?.["x-api-key"];
  if (!expected || key !== expected) {
    return response(403, { error: "Forbidden" });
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
