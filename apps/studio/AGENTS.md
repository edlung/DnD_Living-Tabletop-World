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
