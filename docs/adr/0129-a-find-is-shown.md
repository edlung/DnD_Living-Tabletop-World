# ADR 0129 — A find is shown to the table

Status: Accepted (the owner, 2026-12-27: «Да, разрешаю и дальше по списку и находкам», and 2026-12-28: «и нарисуй находки»; the shape
below is the session's and stays the owner's to overrule). Extended 2026-12-28 to the other 19 books.

## Context

Every book tells of finds: things and traces the players look at to work out what happened, 12 to 18 a book, each with the words the
master reads aloud. In 36 books none of them had a picture. The others had painted things (94 of them carried by no hero), and since the
Master's Book was made anew nothing in it could lay one on the table: the TV knew the view, no page offered it.

## Decision

- **Every find of the 36 books is painted**, 538 in all: on the first day the 252 that are easiest to look at, on the second the papers,
  traces, places and hands. A picture shows only what the words read aloud give. What the find means is the master's secret, and the
  painter is told what not to give away. A find that no honest picture can show may stay words; then its manifest says why.
- **The other 19 books follow** (2026-12-28, 283 finds): so every find of the 55 books can be looked at. Their finds had been missed because
  the books counted as painted: their places, people and things are. Three finds are things the book had painted already; a thing's picture
  is square and the altarpiece's window is not (the umbrella lost its handle there), so they are painted wide after it.
- **What the words name stands clear of the carving**: the arch covers both upper corners and the opening cuts 4–7 % off each side. A new
  picture is looked at on the TV, not only in the book. On 2026-12-29 all 821 were laid under their altarpieces, and 76 were painted on
  from a little farther away; their manifests say what must stay in view (`inView`).
- **Writing in a picture**: papers show unreadable handwriting or print. Only words the master reads aloud from the thing itself may stand
  there in real letters («ОДНА МИНУТА», «ДЕЛО ЗАКРЫТО»): invented signs in their place were taken for a code or for tally marks.
- **The picture lies where the find lies**: on its step in the scene, on its page among «Находки», and as «Показать столу» in the
  scene's list of finds. A find without a picture stays words, and the page says nothing of it.
- **On the TV the thing fills the middle of the altarpiece**, whole and large, and stays in the right wing when the story goes on.
- **A thing's picture stands whole there** (2026-12-28). It is square, and filling the wide opening it lost its top and its foot: an umbrella
  had no handle, a bell no mouth. A picture narrower than the opening now stands whole under the arch (`whole` of a panel, `world/framed.ts`),
  as high as the arch of every altarpiece leaves clear (`tv/opening.ts`). The ground of a painted square melts into a soft continuation of
  itself; a thing cut out of its ground is held up before the place it was found in, dim and out of focus. The 3:2 paintings of places
  and finds fill the opening as before, and so do both wings.
- **The TV does not say the name of a find.** Names such as «Скорлупа ложного очага» tell what it means; only the master reads them.
- **The painted things of the story** that no hero carries are shown from «Вручить», under «Вещи этой истории», by their names.
- Showing a find does not mark it as found: whether the table understood it is the master's to say, with «Стол нашёл».

## Consequences

- `campaigns/<series>/<book>/assets/finds/` holds a WebP a find and a manifest with what each was asked for;
  `scripts/table-packs/find-art.test.ts` checks them. The pack gives a clue its `img`.
- The view on the wire is the old `{ kind: 'item' }` with the key of a thing or of a find, so an older screen shows what it always did.
  The two sets of keys never meet; the same check looks.
- `scripts/table-packs/altar-room.test.ts` lays the square into all 55 altarpieces: one painted anew with a lower arch fails there.
  `tests/table/whole-thing.spec.ts` looks for the four corners of a thing's picture on the glass.
- A find fills the opening, so besides its upper corners a strip at each side is hidden. The 76 finds that lost something there and how
  they were painted anew: `reports/FINDS_IN_VIEW_2026-12-29.md`. `altar-room.test.ts` lays their `inView` under the arch of the book too.
- A new find that changes what is read aloud needs its picture looked at again: no check compares their meaning.
