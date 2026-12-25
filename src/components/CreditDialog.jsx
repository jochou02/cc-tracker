import { signal } from "@preact/signals";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { cardName, creditName, hiddenKey } from "../lib/credits.js";
import { formatAmount, formatCadence, formatDateRange } from "../lib/format.js";
import { PeriodType } from "../data/definitions.js";
import { store } from "../state/appStore.js";
import { CloseIcon } from "./icons.jsx";

const selected = signal(null);

export function openCredit(instance) {
  selected.value = instance;
}

const close = () => {
  selected.value = null;
};

export function CreditDialog() {
  const dialogRef = useRef(null);
  const dirtyRef = useRef(false);
  const instance = selected.value;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (instance && !dialog.open) dialog.showModal();
    if (!instance && dialog.open) dialog.close();
  }, [instance]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={instance ? creditName(instance.creditId, instance.cardId) : "Credit"}
      onClose={close}
      onClick={event => {
        // The dialog element itself is only the click target on its backdrop.
        // Don't let a stray tap there throw away a note being typed.
        if (event.target === dialogRef.current && !dirtyRef.current) close();
      }}
      class="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white text-gray-900 shadow-xl backdrop:bg-black/40"
    >
      {instance && <CreditForm key={instance.id} instance={instance} dirtyRef={dirtyRef} />}
    </dialog>
  );
}

function CreditForm({ instance, dirtyRef }) {
  const saved = store.creditState.value[instance.id] ?? {};
  const [checked, setChecked] = useState(!!saved.checked);
  const [dateUsed, setDateUsed] = useState(saved.dateUsed ?? "");
  const [note, setNote] = useState(saved.note ?? "");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  dirtyRef.current =
    checked !== !!saved.checked || dateUsed !== (saved.dateUsed ?? "") || note !== (saved.note ?? "");

  const hidden = store.hiddenSet.value.has(hiddenKey(instance.cardId, instance.creditId));
  const isAnniversary = instance.periodType === PeriodType.ANNIVERSARY;

  function handleCheckedChange(event) {
    const next = event.currentTarget.checked;
    setChecked(next);
    setDateUsed(next ? dateUsed || store.today.value : "");
  }

  async function save() {
    setSaving(true);
    setFailed(false);
    const ok = await store.saveEntry(instance.id, { checked, dateUsed, note });
    setSaving(false);
    if (ok) {
      dirtyRef.current = false;
      close();
    } else {
      // Stay open so what was typed isn't lost.
      setFailed(true);
    }
  }

  function toggleHidden() {
    store.setHidden(instance.cardId, instance.creditId, !hidden);
    close();
  }

  return (
    <form
      method="dialog"
      class="space-y-4 p-5 sm:p-6"
      onSubmit={event => {
        event.preventDefault();
        save();
      }}
    >
      <div class="relative pr-8">
        <p class="text-xs font-medium text-gray-600">{cardName(instance.cardId)}</p>
        <h2 class="mt-0.5 text-xl font-semibold leading-tight">{creditName(instance.creditId, instance.cardId)}</h2>
        <p class="mt-1 text-sm text-gray-600">
          {formatAmount(instance.amount)} · {formatCadence(instance.cadence)}
          {isAnniversary && " · by anniversary"}
        </p>
        <p class="text-sm text-gray-600">{formatDateRange(instance.startISO, instance.endISO)}</p>
        {instance.description && (
          <p class="mt-2 text-sm leading-relaxed text-gray-700">{instance.description}</p>
        )}
      </div>

      <label class="flex items-center gap-3 rounded-lg bg-gray-50 p-3 font-medium">
        <input
          type="checkbox"
          autofocus
          checked={checked}
          onChange={handleCheckedChange}
          class="size-5 accent-emerald-600"
        />
        Mark as used
      </label>

      <div>
        <label for="credit-date-used" class="mb-1 block text-sm font-medium">
          Date used <span class="font-normal text-gray-600">(optional)</span>
        </label>
        <input
          id="credit-date-used"
          type="date"
          value={dateUsed}
          onInput={event => setDateUsed(event.currentTarget.value)}
          class="rounded-lg border border-gray-300 px-2.5 py-1.5 text-base sm:text-sm"
        />
      </div>

      <div>
        <label for="credit-note" class="mb-1 block text-sm font-medium">
          Note <span class="font-normal text-gray-600">(optional)</span>
        </label>
        <textarea
          id="credit-note"
          rows={3}
          maxLength={2000}
          value={note}
          onInput={event => setNote(event.currentTarget.value)}
          onKeyDown={event => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              save();
            }
          }}
          placeholder="What was this used for?"
          class="w-full resize-y rounded-lg border border-gray-300 p-2.5 text-base sm:text-sm"
        />
      </div>

      {failed && (
        <p role="alert" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          Couldn't save. Your changes are still here, so you can try again.
        </p>
      )}

      <div class="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={toggleHidden}
          class="rounded-lg px-2 py-2 text-sm text-gray-600 underline-offset-2 hover:text-gray-900 hover:underline"
        >
          {hidden ? "Show this credit" : "Hide this credit"}
        </button>
        <div class="flex gap-2">
          <button
            type="button"
            onClick={close}
            class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            class="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={close}
        aria-label="Close"
        class="absolute right-3 top-3 rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
      >
        <CloseIcon />
      </button>
    </form>
  );
}
