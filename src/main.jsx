import { render } from "preact";
import { App } from "./components/App.jsx";
import "./index.css";
import { consumeLinkKey, session } from "./state/auth.js";
import { store } from "./state/appStore.js";

consumeLinkKey();
render(<App />, document.getElementById("app"));
if (session.value) store.showMine();

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && session.value) store.refresh();
});
