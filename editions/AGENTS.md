# Static web editions

The main client and its packs stay in `apps/table`. `pnpm run table:site` adds these optional
documents to the web build only. Keep their links out of the native apps, starter pack and service
worker's initial download. Keep saved games separate. Never import a standalone game as shelf state.

## Lighthouse for three

`lighthouse/` contains the files of the portable edition, first from `510463b6`,
then with the work of 2026-12-17 to 2026-12-20. They open from disk, including the first run.
`LIGHTHOUSE_MODULES.md` says what each module owns: read the paragraph of the feature you touch.
`lighthouse.mjs` (`pnpm run lighthouse:lan`) is the optional local network launcher.
`lan-files.json` is a copy of `files.json` that `--pack` writes; `runtime/` holds bundled libraries. The portable book and player guides are `offline.txt` and `player.txt`.
`files.json` lists the shared player files and the additional DM-only files. No DM data, private
art or session notes belong in the player download or on the TV. The ZIPs and user guide are in
`docs/design/offline-table/`. Update the file lists with any source changes, then run
`python3 scripts/table-packs/editions.py --pack` and `pnpm run test:editions`. Check the archive
digests in the user guide.

The words of the book are the shelf's (`fixtures/campaign-library/lighthouse/`) since 2026-12-26:
`node scripts/table-packs/lighthouse-edition.ts` carries them into `data/dm-book.js`,
`data/materials.generated.js` and `data/cast.generated.js`, and a unit test fails when they are behind.
Never edit those texts by hand. Written by hand for this edition, and changed together with the book:
`scene-cues.js`, `echoes.js`, `council-stories.js`, `spotlight.js`, `hero-scenes.js`. The illustrations are from `510463b6`.

## Illustrated DM references

`illustrated/` is the static export reachable from `campaigns/interface/index.html` in `510463b6`,
with its relative paths intact. Treat it as generated content. Regenerate as a whole from the
matching source version. Do not copy a whole checkout into a site. The release check follows the
links and rejects missing and extra files. These documents include story spoilers for the DM.

Run `python3 scripts/table-packs/editions.py --check` to compare the ZIPs with the source and
traverse the library. The hosted checks are in `tests/table-library/editions.spec.ts`.
