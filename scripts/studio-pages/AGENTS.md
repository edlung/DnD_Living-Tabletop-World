# The studio's kept pages and the illustrated edition

The studio's builders left in offline Stage 1270; their last HTML pages stayed under `campaigns/`
(`index.html`, `players.html`, `maps.html`, `session-*.html`, `interface/<id>.html`, `maps/*.svg`).
The site shows them, with a picture for every scene, as the illustrated DM references
(`editions/illustrated/`). This folder keeps both true. One command after any change of a text, a
hero's build, a fight or a battlefield:

`node scripts/studio-pages/cli.ts` (`--check` writes nothing; `studio-pages.test.ts` does the same)

- The words of the pages are carried by `scripts/campaign-text/spread.py` and `steps.py`. This tool
  writes only what the pack works out: never type a hero's or an opponent's number into a page.
- `pages.ts` builds every book of the shelf with `buildBook` and hands it to the writers below.
- `heroes.ts` the numbers on `players.html`; `reference.ts` the cards of `interface/<id>.html`;
  `fights.ts` the whole `maps.html` from `source/encounters.json` and the counted fights (the three
  family books keep their own page and take a section a fight); `grid.ts` the drawings `maps/*.svg`.
- `edition.ts` makes the edition: everything reachable from `campaigns/interface/index.html`, pages
  with their plates, figures and without the import packages, other files copied. `sync.ts` compares
  and writes, and removes what is not reachable any more.
- The edition's own pictures are nowhere else in the repository: `story-art/NN-MM.webp` (evening NN,
  scene MM; 00 is the evening) and `encounter-art/`, bound to opponents by
  `editions/illustrated-figures.json` (file, table edition, entity key). A new or a removed scene
  needs its plate or stops the script.
- The scenes' scripts («По шагам») are not on these pages: they are the table's.
- «Сломанное колесо» and «Пропавший караван» have no `source/` and no pages; Hollowmere and the old
  Ravenford adventure have a reference page only, whose texts are left as they are.

`python3 scripts/table-packs/editions.py --check` then follows the links once more.
