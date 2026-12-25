import { store } from "../state/appStore.js";
import { View } from "../state/store.js";
import { CardsView } from "./CardsView.jsx";
import { CreditDialog } from "./CreditDialog.jsx";
import { ExpiringView } from "./ExpiringView.jsx";
import { Header } from "./Header.jsx";
import { TimelineView } from "./TimelineView.jsx";
import { Toasts } from "./Toasts.jsx";

const VIEWS = {
  [View.EXPIRING]: ExpiringView,
  [View.TIMELINE]: TimelineView,
  [View.CARDS]: CardsView,
};

export function App() {
  const CurrentView = VIEWS[store.view.value];

  return (
    <>
      <Header />
      <main class="mx-auto max-w-5xl px-4 py-4 sm:px-6 sm:py-6">
        <CurrentView />
      </main>
      <CreditDialog />
      <Toasts />
    </>
  );
}
