# The table relay (`apps/relay`, ADR 0077)

Players' rolls on the TV: a hero card posts a roll to its room, the DM's book listening in that
room hears it and throws it on the TV. No account and no roll in the logs. Since offline Stage
1710 (ADR 0109) it keeps one thing on disk, and only when given a folder (`RELAY_TABLES`): tables'
ciphertext under ids it cannot read (`src/tables.ts`).
Node 24 runs the TypeScript directly (`node src/main.ts`), no dependencies; keep it so (no enums,
no parameter properties: type stripping only).

| File            | Role                                                                                                                                                                                                                                                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/hub.ts`    | Rooms, listeners, the minute limits, the shape of a post                                                                                                                                                                                                                                                                                                              |
| `src/server.ts` | `GET /relay/v1/rooms/<room>/events` (SSE), `POST …/rolls`, `POST …/status` (ADR 0078), `POST …/pause` (ADR 0080), `GET …/cards` + `POST …/conditions` (ADR 0084), `POST …/kept` + `POST …/restore` (ADR 0088), `POST …/table` (ADR 0091), `GET …/tv` + `POST …/screen` (ADR 0092), `POST …/move` (ADR 0116), `PUT`/`GET /relay/v1/tables/<id>` (ADR 0109), `/healthz` |
| `src/main.ts`   | Starts it: `RELAY_ORIGINS` (who may post), `PORT`, `HOST`                                                                                                                                                                                                                                                                                                             |
| `deploy/`       | `compose.yaml` for the VPS                                                                                                                                                                                                                                                                                                                                            |

A status may say its `device` (offline Stage 1590, ADR 0097): ten random hex characters of the
card's own, passed when well-formed, so the book can tell two phones on one hero.

Since offline Stage 1550 (ADR 0095) the book's small words to the cards share one route, `POST
…/tell`: `readTell` checks the envelope (`v`, `campaign`, `kind`, `to`, `body`) and passes the body
as it is under the ordinary limit. A new word of the book's is a new `kind`, not a new route.

`src/recipients.ts` routes `GET …/cards?campaign=…&hero=…` in a trusted room. A bare
legacy stream gets public words only. An addressed `tell` or `restore` from a new book uses
`v: 2` on POST so an earlier relay rejects it. Keep normalized SSE messages at v1. Never
retry an addressed send as a broadcast. A personal gift needs one matching sheet. The
`heard` count measures matched streams, not readers. No accounts or identity checks.
Update the relay and clients together, then reopen older sheets.

The client side is `apps/table/src/remote/`. The DM's book checks every roll again and counts its
total itself: the relay is not trusted.

## On the VPS

`/opt/ltw-relay` holds `src/`, `package.json`, `compose.yaml`, `tables/` (uid 1000) and `.env`
(`RELAY_ORIGINS=https://ltw.vardahei.tech`, `RELAY_PUBLISH=172.16.2.1:18482`); `docker compose up -d`.
The edge Caddy (`/etc/atlas-edge/Caddyfile`, the LTW block) sends `/relay/*` there with
`flush_interval -1` before the static site. A new version: copy `src/`, `docker compose restart`.
`tables/` is copied every day together with the studio's data, and restored the same way: "The daily copy" in
`apps/studio/AGENTS.md`.
