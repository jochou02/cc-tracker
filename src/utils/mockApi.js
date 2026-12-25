// Stand-in for the backend during `npm run dev`. Data stays in this browser's localStorage.
const key = user => `cc-tracker:mock:${user}`;

function read(user) {
  return JSON.parse(localStorage.getItem(key(user))) ?? { creditState: {}, hiddenCredits: [] };
}

function write(user, data) {
  localStorage.setItem(key(user), JSON.stringify(data));
}

export const mockApi = {
  async fetchUserState(user) {
    return read(user);
  },
  async updateCreditState(user, creditId, entry) {
    const data = read(user);
    data.creditState[creditId] = entry;
    write(user, data);
  },
  async updateHiddenCredits(user, hiddenCredits) {
    write(user, { ...read(user), hiddenCredits });
  },
};
