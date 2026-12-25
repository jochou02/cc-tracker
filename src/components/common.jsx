import { store } from "../state/appStore.js";

export function Panel({ children, class: className = "" }) {
  return <div class={`rounded-xl border border-gray-200 bg-white ${className}`}>{children}</div>;
}

export function LoadError() {
  return (
    <Panel class="px-6 py-10 text-center">
      <p class="font-medium">Couldn't load your credits</p>
      <p class="mt-1 text-sm text-gray-600">
        Nothing is lost. Your marks are saved, but they can't be shown right now.
      </p>
      <button
        type="button"
        onClick={() => store.load()}
        class="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
      >
        Try again
      </button>
    </Panel>
  );
}

/** A single-choice button group. */
export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} class="inline-flex rounded-lg bg-gray-100 p-0.5">
      {options.map(option => {
        const selected = option.value === value;
        return (
          <button
            type="button"
            key={option.value}
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            class={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
              selected ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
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
      class={`rounded-full border px-3 py-1 text-sm transition-colors ${
        pressed
          ? "border-gray-900 bg-gray-900 text-white"
          : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
      }`}
    >
      {children}
    </button>
  );
}
