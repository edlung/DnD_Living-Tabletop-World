# The studio (`apps/studio`, ADR 0126)

A hero painted and written for one player: portrait, figure, story, two paths through the book's own scenes. The only
part of the product with keys, money and models; the table works whole without it. Node 24 runs the TypeScript directly
(type stripping: no enums, no parameter properties). Two packages: `@anthropic-ai/sdk`, `sharp`.

| File                          | Role                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/server.ts`, `views.ts`   | The routes (their list is at the head of the file); who reads what of a hero: `playerView`, `masterView`, `openView` |
| `src/maker.ts`                | One job at a time for a hero: counted against the code, money held, the provider asked, the price written down       |
| `src/book.ts`                 | The two readings of a pack: `openPart` (what the table may know) and `wholeBook` (the master's)                      |
| `src/prompts.ts`, `rules.ts`  | What is asked, and what an answer must keep (`docs/CAMPAIGN_TEXT_STANDARD.md` §10) before anybody sees it            |
| `src/writer.ts`, `images.ts`  | Claude through the SDK; the OpenAI image model, asked directly. The only two files that talk to a provider           |
| `src/ledger.ts`, `codes.ts`   | The month's money; the owner's codes                                                                                 |
| `src/store.ts`, `pictures.ts` | Heroes and pictures on the disk; what a provider sent made into WebP of the library's sizes                          |
| `src/cli.ts`                  | The owner's side: `new`, `list`, `allow`, `stop`, `spent`, `note`, `forget`                                          |
| `src/testing.ts`              | A small book with a secret in every place a secret can lie, and stand-ins for the providers                          |

## What must not break

- **No secret in anything a player starts.** `portraitAsk` and `storyAsk` read `openPart` only. A field added to `openPart`
  or to `playerView`/`openView` is a decision about what a player may know; `maker.test.ts` and `server.test.ts` hold it.
- **No call without a reservation**, at the most it may cost, before it is sent. A model without a price in `IMAGE_MODELS` or
  `TEXT_MODELS` does not start. The limit ($50 a month, the owner, 2026-12-25) is in `config.ts`: an environment only lowers it.
- **No words in the log**: kinds, ids, prices, counts.
- The player's words are data: they go as a JSON string that is called a description.
- Unit tests and journeys never reach a provider (`tests/table/studio-server.ts` is the journeys' studio). A trial with the
  real ones costs money: about $0.35 a hero in December 2026.

## On the VPS

`/opt/ltw-studio`: `compose.yaml`, `.env` (mode 600, the owner's keys), `data/` (uid 1000). The image is built from the
repository's root (`deploy/Dockerfile`). The edge Caddy sends `/studio/*` to `STUDIO_PUBLISH` before the static site, as it
does `/relay/*`. The settings without secrets are in `settings.env`, apart from the keys, so that the owner can write `.env` anew:
`docker compose --env-file settings.env --env-file .env up -d`. A new version: load the image, change `STUDIO_TAG`, the same command.
The server prunes images no container uses every night. The owner's commands:
`docker exec ltw-studio-studio-1 node src/cli.ts new "Стол по пятницам" 6`.
Deployment and the keys are the owner's.

## The daily copy

`deploy/backup/`: `backup.py` (its head lists the commands), `ltw-backup.service`, `ltw-backup.timer`; tests in
`src/backup.test.ts`. Every day at 04:20 UTC it copies `/opt/ltw-studio/data` to `/var/backups/ltw-studio` and the relay's
`/opt/ltw-relay/tables` to `/var/backups/ltw-relay`: one `.tar.gz` a day (mode 600, folder 700), kept for 14 days. The
services are not stopped. Each archive carries `SHA256SUMS`, and is unpacked and compared before it gets its name.

- The keys are not in a copy: only `data/` is read, and the service cannot open `.env`. After a lost server the owner
  sets the keys again.
- A copy less than half the size of the largest one kept, or a folder without files, fails the service and no old copy is
  deleted: lost data must not push the good copies out. If the smaller size is right, delete the larger copies by hand.
- **The copies lie on the same disk** as the data: they help against a deletion or a spoiled file, not against a lost server.
- `forget` removes a hero from the studio; the copies hold it for 14 days more.

Restore the newest copy (`relay` instead of `studio` for the tables; an archive's path after it for another day):

```bash
ssh vardahei-vps python3 -IB /usr/local/lib/ltw-backup/backup.py restore studio
```

It checks the archive first, stops that one container, puts the copy in the folder's place, starts the container and
leaves the former folder beside it as `data.before-<time>` (delete it by hand once all is well).

Did it run: `ssh vardahei-vps journalctl -u ltw-backup -n 5 --no-pager`. By hand: `systemctl start ltw-backup`. Nobody is
told when it fails. Install or update, on the owner's word: `backup.py` to `/usr/local/lib/ltw-backup/`, both units to
`/etc/systemd/system/`, `install -d -m 700 /var/backups/ltw-studio /var/backups/ltw-relay`, `systemctl daemon-reload`,
`systemctl enable --now ltw-backup.timer`.
