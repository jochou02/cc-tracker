import { render } from "preact";
import { App } from "./components/App.jsx";
import "./index.css";
import { store } from "./state/appStore.js";

render(<App />, document.getElementById("app"));
store.load();

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") store.refresh();
});
