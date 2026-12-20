# Authored campaign packs

Read the selected campaign's README and AGENTS only. These are original shipped content, not
runtime AI responses or historical test fixtures. Keep player-safe material separate from DM
secrets. Read JSON datasets by field/key; do not load whole generated packages or raster assets.
CampaignPackage references use private local keys; canonical IDs come from the existing server
allocator. No future situation is an executed fact. Art provenance and hashes belong to the pack.

`assets/table-editions/heroes.json` (offline Stage 1630) says of each hero what the table needs
and no edition says — first its `gender` (`m`/`f`), read from the hero's name, description and
portrait. A new hero gets an entry; `scripts/table-packs/books.test.ts` fails without one.
Since offline Stage 1631 the same file names each hero's `build` (`apps/table/src/builds/builds.ts`
`BUILDS`), with `shield` and `weapons` where the hero differs: the pack's sheet — abilities,
skills, weapons, armour class, hit points — is worked out from it, not from the edition's own
numbers. `node scripts/hero-builds/cli.ts` names a build for a hero that has none; one written by
hand is kept. `--class <id>` gives a new class (ADR 0105); `--called` and `--fill` give the Bard
and the Druid where a hero's trade calls for them or the lot gave a class (ADR 0113).
