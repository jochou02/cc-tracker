import { store } from "../state/appStore.js";

/** An iOS inset-grouped container. */
export function Panel({ children, class: className = "" }) {
  return <div class={`overflow-hidden rounded-xl bg-white ${className}`}>{children}</div>;
}

/** The small grey caption above an inset group. */
export function SectionHeader({ children, trailing }) {
  return (
    <div class="flex items-baseline justify-between px-4 pb-1.5 text-[13px] uppercase tracking-wide text-ios-label2">
      <h3>{children}</h3>
      {trailing && <span class="normal-case tracking-normal">{trailing}</span>}
    </div>
  );
}

export function LargeTitle({ children, trailing }) {
  return (
    <div class="flex items-end justify-between gap-3 px-1">
      <h2 class="text-[34px] font-bold leading-tight tracking-tight">{children}</h2>
      {trailing}
    </div>
  );
}

export function LoadError() {
  return (
    <Panel class="px-6 py-10 text-center">
      <p class="font-semibold">Couldn't load your credits</p>
      <p class="mt-1 text-[15px] text-ios-label2">
        Nothing is lost. Your marks are saved, but they can't be shown right now.
      </p>
      <button
        type="button"
        onClick={() => store.load()}
        class="mt-4 rounded-full bg-ios-blue px-5 py-2 text-[15px] font-semibold text-white active:opacity-70"
      >
        Try Again
      </button>
    </Panel>
  );
}

/** iOS segmented control. */
export function Segmented({ label, options, value, onChange, class: className = "" }) {
  return (
    <div role="group" aria-label={label} class={`flex rounded-[9px] bg-[#7676801f] p-0.5 ${className}`}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <button
            type="button"
            key={option.value}
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            class={`flex-1 whitespace-nowrap rounded-[7px] px-3 py-1 text-[13px] font-medium transition-all ${
              selected ? "bg-white text-black shadow-[0_3px_8px_rgba(0,0,0,0.12),0_3px_1px_rgba(0,0,0,0.04)]" : "text-black/80"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** A pill that toggles a filter on and off. */
export function FilterToggle({ pressed, onChange, children }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onChange(!pressed)}
      class={`rounded-full px-3 py-1 text-[13px] font-medium transition-colors ${
        pressed ? "bg-ios-blue text-white" : "bg-white text-ios-blue"
      }`}
    >
      {children}
    </button>
  );
}

/** iOS switch. */
export function Switch({ label, checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      class={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50 ${
        checked ? "bg-ios-green" : "bg-[#e9e9ea]"
      }`}
    >
      <span
        class={`absolute left-0.5 top-0.5 size-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_3px_1px_rgba(0,0,0,0.06)] transition-transform duration-200 ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

/** Reminders-style round checkbox. */
export function CircleCheck({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      class={`flex size-[24px] shrink-0 items-center justify-center rounded-full border-2 transition-colors disabled:opacity-60 ${
        checked ? "border-ios-green bg-ios-green text-emerald-900" : "border-[#c7c7cc] bg-white"
      }`}
    >
      {checked && (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 12l5 5L20 7" />
        </svg>
      )}
    </button>
  );
}
