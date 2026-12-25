# Credit Card Perks Tracker

A small app for a household to track statement credits across their credit cards: what's
expiring, what's been used, and what each card offers.

- **Expiring:** unused credits available today, sorted by deadline, value, or card. Tick one to mark it used.
- **Timeline:** every credit period across a year, including ones that were missed.
- **Cards:** benefits, earning rates, and a switch to stop tracking credits you don't care about.

## Development

```sh
npm install
npm run dev     # Uses a mock API in localStorage, and never touches production
npm test        # Frontend and backend unit tests
npm run build   # Production build, into dist/
```

Requires Node 22 or later.

## How it's put together

- **Frontend** ([src/](src/)): Vite, Preact with signals, and Tailwind, hosted on GitHub Pages.
- **Backend** ([backend/](backend/)): AWS SAM stack with an HTTP API, two Lambdas, and one DynamoDB table.

Credit periods are computed at runtime from the static definitions in
[src/data/definitions.js](src/data/definitions.js). The backend stores only what users do:
their marks and which credits they've hidden.

### Things to be careful with

- **Instance IDs are persisted.** A user's marks are keyed by
  `{cardId}_{creditId}_{startISO}_{endISO}`. Renaming a card or credit ID, or changing a period
  type, cadence, or anniversary date, orphans marks on the affected periods. A snapshot test
  guards the format.
- **Don't delete a credit when an issuer drops it.** Set `validTo` on it instead, so past years
  keep their history. Cards can similarly set `openedDate` and `closedDate`.
- **Dates:** periods are calendar dates and "today" is the viewer's local date. Compare them as
  ISO strings; never compare a period to the current instant.

## Deploying

**Frontend:** every push to `main` runs the tests, then builds and publishes the site through
[GitHub Actions](.github/workflows/deploy.yml). In the repo's Pages settings, the source must be
"GitHub Actions", and the custom domain is set there too.

**Backend:** run from `backend/`. `samconfig.toml` is not committed.

```sh
sam build && sam deploy
```

Deploy backend changes before any frontend that depends on them.

### Sign-in

Each person has their own key, `<user>.<random>`, sent as `https://cc.jchou.me/#key=<key>`.
Opening the link stores the key in that browser. Any valid key can read every page, but a key
can change only its own user's marks. The stack's `UserKeyHashes` parameter holds only SHA-256
hashes (`user:hex,user:hex`), and the list of valid users comes from it. To add a person or
replace a lost key, generate a new key, deploy its hash, and send the new link:

```sh
node -e 'const c=require("crypto"),k="amy."+c.randomBytes(24).toString("base64url");console.log(k,c.createHash("sha256").update(k).digest("hex"))'
```

`AllowLegacyKey=true` also accepts the old shared `x-api-key`. Keep it `false` except during a
switchover.
