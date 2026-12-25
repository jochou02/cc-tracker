import { store } from "../state/appStore.js";
import { View } from "../state/store.js";
import { Segmented } from "./common.jsx";
import { CardIcon, ClockIcon, TimelineIcon } from "./icons.jsx";

const TABS = [
  { value: View.EXPIRING, label: "Expiring", Icon: ClockIcon },
  { value: View.TIMELINE, label: "Timeline", Icon: TimelineIcon },
  { value: View.CARDS, label: "Cards", Icon: CardIcon },
];

export function Header() {
  const people = Object.entries(store.users).map(([id, user]) => ({ value: id, label: user.name }));

  return (
    <header class="sticky top-0 z-30 border-b border-black/[0.08] bg-ios-bg/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150">
      <div class="mx-auto flex max-w-5xl items-center gap-4 px-4 py-2.5 sm:px-6">
        <h1 class="hidden shrink-0 text-[17px] font-semibold sm:block">Card Perks</h1>
        <Segmented
          label="Person"
          options={people}
          value={store.userId.value}
          onChange={store.setUser}
          class="w-full sm:ml-auto sm:w-auto"
        />
        <Segmented
          label="View"
          options={TABS}
          value={store.view.value}
          onChange={store.setView}
          class="hidden sm:flex"
        />
      </div>
    </header>
  );
}

/** Bottom tab bar on phones; the header carries the views on wider screens. */
export function TabBar() {
  return (
    <nav
      aria-label="Views"
      class="fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] bg-white/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 sm:hidden"
    >
      <div class="flex">
        {TABS.map(({ value, label, Icon }) => {
          const current = store.view.value === value;
          return (
            <button
              type="button"
              key={value}
              aria-current={current ? "page" : undefined}
              onClick={() => store.setView(value)}
              class={`flex flex-1 flex-col items-center gap-0.5 pb-1 pt-2 text-[10px] font-medium ${
                current ? "text-ios-blue" : "text-ios-label3"
              }`}
            >
              <Icon size={24} />
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
