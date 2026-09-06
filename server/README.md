# Trivia Arena — realtime server

Node + Express + Socket.io. Owns matchmaking, the authoritative match clock, and
persistence. The browser is only a renderer: it never decides a score.

```bash
cd server
npm install
npm start          # http://localhost:4000
npm run smoke      # plays a full 7-round match against a running server
```

Runs with no database. `DATABASE_URL` is optional until you want history to
survive a restart.

## Why the clock lives here

Both players must see the same 10 seconds. Every `round:start` carries the
server's `serverTime` and the absolute `deadline`, so each client renders
`deadline - (now + drift)` instead of starting its own timer. Elapsed time for
scoring is measured on the server from its own round anchor — a client never
reports how fast it was, so it cannot lie about it.

Answers arriving within `LATE_ANSWER_GRACE_MS` (400ms) of the deadline are still
scored, which absorbs round-trip time without letting anyone buy extra seconds.

## Socket protocol

### Client → server

| Event | Payload | Notes |
| --- | --- | --- |
| `player:identify` | `{ userId?, username?, xp?, mmr? }` | Optional. A guest identity is minted otherwise. |
| `queue:join` | `{ disciplineId, selection? }` | `selection` is `{ subTopicId?, medium?, season?, episode? }`. |
| `queue:leave` | — | Removes the ticket from every bucket. |
| `answer:submit` | `{ round, choice }` | `choice` is 0–3. Ignored for a stale round or a second submission. |
| `time:sync` | `clientSentAt`, ack callback | Ack returns `{ clientSentAt, serverTime }` for drift estimation. |

### Server → client

| Event | Payload |
| --- | --- |
| `player:identified` | `{ playerId, username, xp, mmr }` |
| `queue:waiting` | `{ disciplineId, position }` |
| `queue:error` | `{ message }` |
| `match:found` | `{ matchId, you, opponent, disciplineId, selection, totalRounds, roundSeconds, serverTime, startsAt }` |
| `round:start` | `{ round, totalRounds, question: { id, prompt, options }, roundSeconds, serverTime, deadline, scores }` |
| `round:locked` | `{ round, playerId }` — someone answered, without revealing what |
| `round:reveal` | `{ round, reason, correctIndex, results[], scores, serverTime, nextAt }` |
| `match:end` | `{ outcome, playerScore, opponentScore, xpBefore, xpGained, mmrBefore, mmrDelta, roundLog, endReason }` |
| `match:opponent-left` | `{ matchId }` |

`round:start` deliberately omits `correctIndex`; it first appears in
`round:reveal`. The `match:end` payload mirrors the client's `LastMatchSummary`
(with `botScore` renamed `opponentScore`) so the existing results screen can
bind to it with almost no change.

### Lifecycle

```
queue:join ─┬─ no partner ─→ queue:waiting
            └─ partner ────→ match:found ──(2s)──→ round:start
                                                       │
                              round:locked ←───────────┤
                                                       ▼
                              round:reveal ←── both answered | deadline
                                     │
                       ┌─────────────┴─────────────┐
                  (2s) rounds 1-6              round 7
                       ▼                            ▼
                  round:start                   match:end
```

A disconnect mid-match sends `match:opponent-left` to the survivor and ends the
match as `FORFEIT` — the survivor takes the win, the leaver takes the loss.

## REST

| Route | Purpose |
| --- | --- |
| `GET /health` | Uptime, queue depth, active matches, database state. |
| `GET /api/catalog` | Shipped disciplines and sub-sections. |
| `POST /api/telemetry` | Batch sink for the client's `telemetryQueue`. |

## Database

Optional. Set `DATABASE_URL` in the project-root `.env`, then:

```bash
cd server
npm run db:migrate    # create and apply the migration
npm run db:generate   # emit the client into server/generated/prisma
```

The schema is at [`../prisma/schema.prisma`](../prisma/schema.prisma); Prisma 7
keeps the connection URL in [`prisma.config.ts`](./prisma.config.ts) instead.
Prisma 7 emits the client as TypeScript, which is why the npm scripts run Node
with `--experimental-strip-types` (a no-op on Node ≥ 22.18, where stripping is
the default).

Everything in `lib/persistence.js` is a no-op when the database is absent, so
matches keep running and only history is lost.

## Not wired yet

The React client still plays the local bot. Swapping it over means replacing the
`useMatchEngine` timers with `round:start` / `round:reveal` handlers and letting
`match:end` populate `lastMatch` — the store shape already matches.
