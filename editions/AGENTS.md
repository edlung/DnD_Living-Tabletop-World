# Static web editions

The main client and its packs stay in `apps/table`. `pnpm run table:site` adds these optional
documents to the web build only. Keep their links out of the native apps, starter pack and service
worker's initial download.

The separate Lighthouse for three (`editions/lighthouse/`, its ZIPs and its hosted copy at
`/lighthouse/`) was removed on 2026-12-29 on the owner's word: the Lighthouse is played from the
shelf like every other book. Its sources are in git history up to `1cf733de6`.

## Illustrated DM references

`illustrated/` is generated: `node scripts/studio-pages/cli.ts` rebuilds it from the studio's kept
pages under `campaigns/` and the pictures only it has (`story-art/`, `encounter-art/`, bound by
`illustrated-figures.json`; see `scripts/studio-pages/AGENTS.md`). Never edit its pages by hand: a
unit test fails when they are behind. Since 2026-12-27 it offers no import packages. The release
check follows the links and rejects missing and extra files. These documents include story spoilers
for the DM.

Run `python3 scripts/table-packs/editions.py --check` to
traverse the library. The hosted checks are in `tests/table-library/editions.spec.ts`.
