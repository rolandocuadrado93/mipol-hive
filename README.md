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

On an empty PostgreSQL database, run `db/01-schema.sql` and then `db/02-sample-data.sql`.
Create a file called `.env.local` with the connection string. Git ignores it, so it never reaches GitHub:

```
DATABASE_URL=postgresql://...
```

Without it, the app shows the sample games in `data/sample`.

## How it is organized

| Folder | What it holds | What it knows about |
| --- | --- | --- |
| `app/` | Pages. Each folder is an address: `app/(app)/catalog` is `/catalog` | Components, rules, texts |
| `components/` | Pieces shared by several pages | Rules, texts |
| `rules/` | Business rules: what fits in a plan, what ships next, prices | Nothing else: plain functions |
| `data/` | The only place that reads or saves data | Rules |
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
- [ ] Accounts: email, Google and guest
- [ ] Rentals, queue and returns saved on the server
- [ ] Test payments with Stripe
- [ ] Game data and covers from BoardGameGeek

Until accounts exist, the demo is saved in the visitor's browser.
