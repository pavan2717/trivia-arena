# Trivia Arena

A frictionless 1v1 trivia arena. Dark-mode glassmorphism, a 10-second round
clock, and a dual XP/MMR economy. React 19 + Vite + TypeScript + Tailwind v4 +
Zustand + Framer Motion, with a Node/Socket.io server for real-time matches.

## Quick start

```bash
npm install
npm run dev            # http://localhost:5173
```

That's everything the player app needs — questions ship with the bundle and
progress persists to `localStorage`.

The realtime server is optional and runs separately:

```bash
npm run server:install
npm run server         # http://localhost:4000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Typecheck (`tsc -b`) then production bundle into `dist/` |
| `npm run preview` | Serve the built bundle locally |
| `npm run lint` | oxlint over `src/` |
| `npm run server` | Start the Socket.io match server |
| `npm run server:dev` | Same, with `--watch` |

## The two surfaces

The app is split down the middle, and the split is enforced: `src/admin/**` may
import from `src/components/**`, never the reverse.

**`/` — the player app.** Quick Match, the arena carousel, the sub-topic drawer,
the 7-round match, and the results screen. No admin tooling is reachable or even
bundled into this path's component tree.

**`/admin` — the Admin Forge.** Navigate directly to
[http://localhost:5173/admin](http://localhost:5173/admin), or click the small
gear in the bottom-right of the dashboard footer. Four tabs:

- **Bulk import** — paste or drop a CSV, see every row validated and mapped
  before committing.
- **Arenas** — create, edit, reorder, and purge disciplines and their
  sub-sections. The order here is the left-to-right order on the dashboard.
- **Question bank** — shipped vs imported counts per arena, with per-arena purge.
- **Telemetry** — the batched `ANSWER_CLICKED` events flushed at the end of each
  match.

The right-hand **Live preview** renders the real `CategoryCard` and
`QuestionCard` components against your draft, so what you see is literally what
players get. It appears at viewport widths of 1024px and up.

## Bulk CSV import

Header row, in this exact order:

```csv
id,categoryId,prompt,a,b,c,d,correctIndex,subTopicId,medium,season,episode
```

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | Your own stable key. Re-importing the same id **overwrites** that question. |
| `categoryId` | yes | Slug (`silver-screen`) or display name (`The Silver Screen`). |
| `prompt` | yes | The question text. |
| `a` `b` `c` `d` | yes | The four options. All four must be non-empty. |
| `correctIndex` | yes | `0`–`3` or `A`–`D`. |
| `subTopicId` | no | Slug (`ss-auteurs`) or name (`Auteurs & Palme`). Must belong to the discipline. |
| `medium` | no | `movies` or `series`. Inferred from the sub-section when omitted. |
| `season` | no | Integer. Used to bias the Episode Deep Cut lane. |
| `episode` | no | Integer. |

Format rules:

- The header row is optional — it's detected by the presence of `prompt` or
  `categoryId` and skipped when found.
- Comma, tab, and semicolon all work as delimiters.
- Wrap any field containing a delimiter in double quotes:
  `"In The Last of Us, which actor plays Joel?"`. Escape a literal quote by
  doubling it (`""`).
- Rows are validated individually. A bad row is rejected with a reason and the
  rest still import.

Example:

```csv
id,categoryId,prompt,a,b,c,d,correctIndex,subTopicId,medium,season,episode
ss-csv-1,silver-screen,Who directed Inception?,Christopher Nolan,David Fincher,Denis Villeneuve,Quentin Tarantino,0,ss-auteurs,movies,,
ss-csv-2,The Silver Screen,"In The Last of Us, which actor plays Joel?",Pedro Pascal,Andrew Lincoln,Benedict Cumberbatch,Oscar Isaac,A,Prestige Drama,series,1,1
```

## Persistence

Client state lives in `localStorage` under four keys, all accessed through
`src/lib/storage.ts`:

| Key | Contents |
| --- | --- |
| `trivia-arena-profile` | XP, MMR, matches played, registration prompt state |
| `trivia-arena-catalog` | Arenas and sub-sections, including their order |
| `trivia-arena-imported-questions` | CSV-imported questions layered over the shipped bank |
| `trivia-arena-telemetry` | Flushed telemetry batches (capped at 25) |

Reads revive and validate every field, so a malformed entry is dropped
individually instead of resetting the whole store. If the browser blocks storage
entirely — Safari private mode, disabled site data — reads and writes fall back
to an in-memory mirror and the app keeps working for the session.

To reset a browser to a clean slate, clear site data, or use **Restore
defaults** in the Arenas tab and **Purge all imports** in the Question bank tab.

## Deployment

Static SPA out of `dist/`. Both [`vercel.json`](./vercel.json) and
[`netlify.toml`](./netlify.toml) are checked in; the important part is the
catch-all rewrite to `/index.html`, without which a hard refresh on `/admin`
returns a 404.

```bash
npm run build && npm run preview
```

Copy [`.env.example`](./.env.example) to `.env` for the realtime server and
database. `DATABASE_URL` is optional — the server runs fully in memory without
it. See [`server/README.md`](./server/README.md) for the socket protocol and
[`prisma/schema.prisma`](./prisma/schema.prisma) for the Postgres schema.

## Layout

```
src/
  app/          ClientApp and AdminForge roots, chosen by src/App.tsx
  components/   Player-facing UI
  admin/        Admin Forge panels (may import components/, never vice versa)
  lib/          Scoring, economy, storage, CSV, catalog, router
  services/     QuestionService — the only way UI reads question data
  store/        Zustand game store
  data/         Shipped categories, sub-topics, and questions
server/         Express + Socket.io realtime match server
prisma/         PostgreSQL schema
```
