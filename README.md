# MIPOL HIVE

Board game rental: rent single games by the week, or choose a plan and swap them whenever you like.
A portfolio project in English and Spanish. Nothing is really rented or charged.

## Run it

Needs Node 22 or later.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # business rules and translations
npm run lint
npm run build
```

### The database

On an empty PostgreSQL database, run the files in `db/` in order: `01`, `02`, `03`, `04`, `05`, `06`, `07` and `08`.
The last line of `04` explains how to give an account the store dashboard.
Create a file called `.env.local` with the settings below. Git ignores it, so it never reaches GitHub:

```
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=a long random text

# Optional: "Continue with Google"
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Optional: test payments with Stripe. Only test keys work, so the site can never charge real money
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Without `DATABASE_URL`, the app shows the sample games in `data/sample` and nobody can log in.

## How it is organized

| Folder | What it holds | What it knows about |
| --- | --- | --- |
| `app/` | Pages. Each folder is an address: `app/(app)/catalog` is `/catalog` | Components, rules, texts |
| `components/` | Pieces shared by several pages | Rules, texts |
| `rules/` | Business rules: what fits in a plan, what ships next, prices | Nothing else: plain functions |
| `data/` | The only place that reads or saves data. `actions.ts` holds everything a person can change | Rules |
| `i18n/` | Every text on screen, in English and Spanish | — |
| `db/` | Database schema and sample data for PostgreSQL | — |

Three ideas keep it easy to change:

1. **The rules do not know about screens or the database.** They receive data and return data, so they can be tested on their own and reused by a server or a mobile app.
2. **Screens ask `data/`, never the source.** `data/shop.ts` reads Neon, or the sample files if there is no database, and the screens do not notice.
3. **`es.ts` must match `en.ts`.** If a text is missing in one language, TypeScript refuses to build.

In each page folder, `page.tsx` runs on the server and `screen.tsx` in the browser.
Folders in parentheses, such as `(account)`, group pages and do not appear in the address.

## Status

- [x] Every screen, on phone and desktop, in two languages
- [x] Business rules with tests
- [x] Catalog, plans and pickup points from Neon (PostgreSQL)
- [x] Accounts with Better Auth: email, Google and guest
- [x] Rentals, queue, returns, alerts and store dashboard on the server
- [x] Test payments with Stripe: rentals, refundable deposits and monthly plans
- [ ] Game data and covers from BoardGameGeek

Each guest gets their own demo shop: a copy of every box, a customer returning a game and a dashboard. Nothing they do touches the real one.
