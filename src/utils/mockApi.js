// Stand-in for the backend during `npm run dev`. Data stays in this browser's localStorage.
// Like the real API, it rejects requests without a key and saves only to the key holder's page.
import { session } from "../state/auth.js";

const key = user => `cc-tracker:mock:${user}`;

function read(user) {
  return JSON.parse(localStorage.getItem(key(user))) ?? { creditState: {}, hiddenCredits: [] };
}

function write(user, data) {
  localStorage.setItem(key(user), JSON.stringify(data));
}

function check(user) {
  const me = session.value?.user;
  if (!me) throw Object.assign(new Error("Sign in required"), { status: 401 });
  if (user !== undefined && user !== me) throw Object.assign(new Error("Not your page"), { status: 403 });
}

export const mockApi = {
  async fetchUserState(user) {
    check();
    return read(user);
  },
  async updateCreditState(user, creditId, entry) {
    check(user);
    const data = read(user);
    data.creditState[creditId] = entry;
    write(user, data);
  },
  async updateHiddenCredits(user, hiddenCredits) {
    check(user);
    write(user, { ...read(user), hiddenCredits });
  },
};
