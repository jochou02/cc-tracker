import { signal } from "@preact/signals";

const DURATION_MS = 3000;
const DURATION_WITH_ACTION_MS = 7000;

let nextId = 1;

export const toasts = signal([]);

export function dismissToast(id) {
  toasts.value = toasts.value.filter(toast => toast.id !== id);
}

/** @param {{ type?: "success"|"error", action?: { label: string, onClick: () => void } }} [options] */
export function showToast(message, { type = "success", action } = {}) {
  const id = nextId++;
  toasts.value = [...toasts.value, { id, message, type, action }];
  setTimeout(() => dismissToast(id), action ? DURATION_WITH_ACTION_MS : DURATION_MS);
  return id;
}
