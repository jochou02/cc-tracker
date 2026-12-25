import { session } from "../state/auth.js";
import { store } from "../state/appStore.js";
import { View } from "../state/store.js";
import { CardsView } from "./CardsView.jsx";
import { CreditDialog } from "./CreditDialog.jsx";
import { ExpiringView } from "./ExpiringView.jsx";
import { Header, TabBar } from "./Header.jsx";
import { SignIn } from "./SignIn.jsx";
import { TimelineView } from "./TimelineView.jsx";
import { Toasts } from "./Toasts.jsx";

const VIEWS = {
  [View.EXPIRING]: ExpiringView,
  [View.TIMELINE]: TimelineView,
  [View.CARDS]: CardsView,
};

export function App() {
  if (!session.value) return <SignIn />;
  if (store.status.value === "unauthorized") return <SignIn rejected />;

  const CurrentView = VIEWS[store.view.value];

  return (
    <>
      <Header />
      <main class="mx-auto max-w-5xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-10 sm:pt-6">
        <ReadOnlyBanner />
        <CurrentView />
      </main>
      <TabBar />
      <CreditDialog />
      <Toasts />
    </>
  );
}

function ReadOnlyBanner() {
  if (store.canEdit.value) return null;
  const name = store.user.value.name;

  return (
    <div class="mx-auto mb-4 flex max-w-2xl items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5 text-[15px]">
      <span class="text-ios-label2">
        Viewing <span class="font-semibold text-black">{name}'s</span> credits · read-only
      </span>
      <button type="button" onClick={() => store.showMine()} class="shrink-0 font-medium text-ios-blue">
        My Credits
      </button>
    </div>
  );
}
