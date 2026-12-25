import { signal } from "@preact/signals";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { cardName, creditName, hiddenKey } from "../lib/credits.js";
import { formatAmount, formatCadence, formatDateRange } from "../lib/format.js";
import { PeriodType } from "../data/definitions.js";
import { store } from "../state/appStore.js";
import { Switch } from "./common.jsx";

const selected = signal(null);

export function openCredit(instance) {
  selected.value = instance;
}

const close = () => {
  selected.value = null;
};

/** An iOS-style sheet: docked to the bottom on phones, centered on wider screens. */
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
      class="mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-full overflow-y-auto rounded-t-[14px] bg-ios-bg text-black shadow-2xl backdrop:bg-black/30 sm:m-auto sm:max-w-md sm:rounded-[14px]"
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
  // Other people's credits open read-only.
  const readOnly = !store.canEdit.value;
  const isAnniversary = instance.periodType === PeriodType.ANNIVERSARY;
  const name = creditName(instance.creditId, instance.cardId);

  function setUsed(next) {
    setChecked(next);
    setDateUsed(next ? dateUsed || store.today.value : "");
  }

  async function save() {
    if (readOnly) return close();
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
      class="pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      onSubmit={event => {
        event.preventDefault();
        save();
      }}
    >
      {/* Grabber + navigation bar */}
      <div class="sticky top-0 z-10 bg-ios-bg/90 backdrop-blur-xl">
        <div class="mx-auto mt-1.5 h-[5px] w-9 rounded-full bg-black/15 sm:hidden" />
        <div class="grid grid-cols-[1fr_auto_1fr] items-center px-4 py-2.5">
          {readOnly ? (
            <span />
          ) : (
            <button type="button" onClick={close} class="justify-self-start text-[17px] text-ios-blue">
              Cancel
            </button>
          )}
          <span class="text-[17px] font-semibold">Credit</span>
          {readOnly ? (
            <button type="button" onClick={close} class="justify-self-end text-[17px] font-semibold text-ios-blue">
              Done
            </button>
          ) : (
            <button
              type="submit"
              disabled={saving}
              class="justify-self-end text-[17px] font-semibold text-ios-blue disabled:opacity-40"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          )}
        </div>
      </div>

      <div class="space-y-6 px-4 pt-2">
        <div class="px-1">
          <p class="text-[13px] font-medium uppercase tracking-wide text-ios-label2">{cardName(instance.cardId)}</p>
          <h2 class="mt-1 text-[24px] font-bold leading-tight tracking-tight">{name}</h2>
          <p class="mt-1 text-[15px] text-ios-label2">
            {formatAmount(instance.amount)} · {formatCadence(instance.cadence)}
            {isAnniversary && " · by anniversary"}
          </p>
          <p class="text-[15px] text-ios-label2">{formatDateRange(instance.startISO, instance.endISO)}</p>
          {instance.description && (
            <p class="mt-2 text-[15px] leading-snug text-black/80">{instance.description}</p>
          )}
        </div>

        <div class="overflow-hidden rounded-[10px] bg-white">
          <div class="flex items-center justify-between gap-3 py-2 pl-4 pr-3">
            <span>Used</span>
            <Switch label="Mark as used" checked={checked} onChange={setUsed} disabled={readOnly} />
          </div>
          <label class="ml-4 flex items-center justify-between gap-3 border-t border-ios-separator py-2.5 pr-3">
            <span>Date used</span>
            <input
              type="date"
              disabled={readOnly}
              value={dateUsed}
              onInput={event => setDateUsed(event.currentTarget.value)}
              class="rounded-md bg-ios-fill/70 px-2 py-1 text-[17px] text-ios-blue"
            />
          </label>
        </div>

        <div>
          <label for="credit-note" class="block px-4 pb-1.5 text-[13px] uppercase tracking-wide text-ios-label2">
            Note
          </label>
          <textarea
            id="credit-note"
            rows={3}
            maxLength={2000}
            readOnly={readOnly}
            value={note}
            onInput={event => setNote(event.currentTarget.value)}
            onKeyDown={event => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                save();
              }
            }}
            placeholder={readOnly ? "No note" : "What was this used for?"}
            class="block w-full resize-none rounded-[10px] bg-white px-4 py-3 text-[17px] placeholder:text-ios-label3 focus:outline-none"
          />
        </div>

        {failed && (
          <p role="alert" class="rounded-[10px] bg-ios-red/10 px-4 py-3 text-[15px] text-ios-red">
            Couldn't save. Your changes are still here, so you can try again.
          </p>
        )}

        {!readOnly && (
        <div>
          <button
            type="button"
            onClick={toggleHidden}
            class={`w-full rounded-[10px] bg-white px-4 py-3 text-left text-[17px] active:bg-ios-fill ${
              hidden ? "text-ios-blue" : "text-ios-red"
            }`}
          >
            {hidden ? "Show This Credit" : "Hide This Credit"}
          </button>
          <p class="px-4 pt-1.5 text-[13px] leading-snug text-ios-label2">
            {hidden
              ? "This credit is hidden from your totals and the Expiring list."
              : "Hidden credits are left out of your totals and the Expiring list. You can show them again anytime."}
          </p>
        </div>
        )}
      </div>
    </form>
  );
}
