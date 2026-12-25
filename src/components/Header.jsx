import { store } from "../state/appStore.js";
import { View } from "../state/store.js";

const TABS = [
  { value: View.EXPIRING, label: "Expiring" },
  { value: View.TIMELINE, label: "Timeline" },
  { value: View.CARDS, label: "Cards" },
];

export function Header() {
  return (
    <header class="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-3">
          <h1 class="font-semibold tracking-tight">Card Perks</h1>
          <UserSwitcher />
        </div>
        <nav aria-label="Views" class="-mb-px mt-1 flex gap-5">
          {TABS.map(tab => {
            const current = store.view.value === tab.value;
            return (
              <button
                type="button"
                key={tab.value}
                aria-current={current ? "page" : undefined}
                onClick={() => store.setView(tab.value)}
                class={`border-b-2 py-2 text-sm font-medium transition-colors ${
                  current
                    ? "border-gray-900 text-gray-900"
                    : "border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

function UserSwitcher() {
  return (
    <div role="group" aria-label="Person" class="flex items-center gap-1">
      {Object.entries(store.users).map(([id, user]) => {
        const selected = id === store.userId.value;
        return (
          <button
            type="button"
            key={id}
            aria-pressed={selected}
            onClick={() => store.setUser(id)}
            class={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
              selected ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {user.name}
          </button>
        );
      })}
    </div>
  );
}
