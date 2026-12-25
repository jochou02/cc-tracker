// `npm run dev` uses a mock API in localStorage (see mockApi.js), so local work never touches production.
export const API_BASE_URL = import.meta.env.DEV
  ? ""
  : "https://paat0j08s3.execute-api.us-west-2.amazonaws.com/prod";
export const API_KEY = "randomrandom-string";
