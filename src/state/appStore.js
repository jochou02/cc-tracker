import { computed } from "@preact/signals";
import { USERS } from "../data/definitions.js";
import { httpApi } from "../utils/api.js";
import { API_BASE_URL } from "../utils/config.js";
import { mockApi } from "../utils/mockApi.js";
import { session } from "./auth.js";
import { createStore } from "./store.js";
import { showToast } from "./toasts.js";

export const store = createStore({
  api: API_BASE_URL ? httpApi : mockApi,
  users: USERS,
  notify: showToast,
  storage: window.localStorage,
  me: computed(() => session.value?.user ?? null),
});
