# Work order: the Master's Book, leafing and comfort

The owner's words, 2026-12-28: «Проверь удобство использования книги мастера. Когда листаешь страницы вперед и назад,
взаимодействуешь с элементами интерфейса и снова листаешь страницы. Мне кажется там что-то не так.» Then: «Сделай еще полное
исследование. Я пробежался по книге. Можно было бы сделать удобнее.» The study named twelve proposals; asked «Делать номера 1–4?» he
answered «Да», and then: «продолжай пока не устранишь все недочеты и проблемы», which takes in proposals 5–12 and the testers' smaller
findings. Branch `claude/book-leafing` from main 25a53062c. Not authorized: a commit, a pull request, a merge, a deployment.

## How it was found

Scripts that leafed on, pressed something and leafed back, printing after every press the page, the open step, the scroll of each page
and the way on; then four helpers who played masters with only the screen (a family's first evening, a fight on a tablet, an evening
prepared at home, a table that never follows the script), about 380 presses. No people were watched.

## Leafing and pressing, mended

| What went wrong | Now |
| --- | --- |
| The next page opened scrolled to where the last one was read, its picture cut; the same with another face, find or fight | What is opened begins at its top, what is come back to stands at its line (`master/lines.ts`) |
| A mark on a page ahead threw the book back to the first step that was passed over | A mark only leads on |
| The open step, a check half written and one half thrown were lost by leafing on and back | The page lies as it was left; an unfinished check waits under its seal |
| The book opened at another bookmark, or in the next evening, showed a scene's first page | It opens at the step where the table stopped |
| A field put away after a fight left the scene at its first step | It is the step the fight broke off |
| A second quick press, a phone's word or a late letter cut the turning leaf off | Every press turns its leaf; what is drawn under it leaves it alone |
| «Кости» threw the master from «Герои» into the scene and the page to its top | The tray lies over any page and changes none |
| Scenes only leafed through stood in the chronicle, and on the TV when the evening was closed | The chronicle goes by the game |
| «айник» скрипит»: a painted initial swallowed the opening quote (22 texts) | The quote stands small beside the letter |

## Proposals 1–4

1. **Where the game is and where the master reads.** The head of a page names the scene, its place in the evening and the page. The ring
   and the ribbon stand only at the game's step. On another page: «Играем: шаг 4», «Вернуться к игре», and «Играть отсюда» in place of
   «Дальше». The contents mark the scene («стол здесь»).
2. **The right page holds the open step.** What the book says of the scene stands open under its first step and in one line under the
   others; the end of a scene says what comes next and what was not found instead of telling the left page again.
3. **The great press is in view.** It stands under the card in a row of its own. A former master's note stands on the left, where there is
   room, one on a page.
4. **Played words can be read.** They keep their size (a style of the bookshelf had shrunk them by its name). Before an evening «Дальше»
   marks nothing, and the book remembers the page that was read.

Decisions of this session, the owner's to overrule: showing a picture no longer marks its step played, «Дальше» does; a page ahead that lies
open for three minutes on an evening becomes the game's own; Enter on a page that is only looked at leads back to the game.

## Proposals 5–12

5. **An evening begins and ends by the master's word.** No picture begins one. The gathering offers the next evening and, apart, the page that
   lies open. A closed evening is opened again or, when it was only a try, taken out; a night is taken back.
6. **The table is cleared where it was laid.** A portrait, a letter, a find and the dark say «Убрать со стола» where they were shown; a long letter
   is turned there. «Вернуть, как было» on the page of the table; a person shown by mistake leaves the TV and the chronicle. After a fight or
   a rest the table shows what it showed before.
7. **Without phones.** The number on the die, the book adds the bonus (or the sum, as the table likes); every initiative on one sheet; a
   player's own throw before the book's; coins, things and letters written on the hero's page, handed to a phone when one comes; hit dice by
   the fire. The TV and the notes say that phones are optional.
8. **In a fight.** «К бою» from every page of the story; the table's own fight on top of its page; a line under the name that is always there, so the
   keys stay in place; the conditions a table marks most stand first and last until taken off; no last «Готово»; a step back opens the blow
   again; «Как это было» is told from the beginning.
9. **Finding and preparing.** A find's words are read on the left page; «Вся правда» begins with what really happened (the book's own master
   sheet, 48 of 55 books); all notes of the master's in one list under the contents; a person's scenes; the memo and the handouts of one
   evening on paper, the press always in view; the file of a game says what is in it; the browser's «Назад» leads to the scene.
10. **«Найти» at the head of every left page.**
11. **«Дальше» at one place**, the foot of the left page, unlike the hands.
12. **Small things.** Whole faces in the turn cards of a tablet; no empty circle for whoever has only a figure (Омб, Берест); a call to roll before the
    word of a gift on a phone; a lying hero beside, not behind, whoever stands before them; a call beside a letter on the TV, not over it; the
    master's throw for everybody seen in the book; the age of the first book on the shelf.

## Three more testers on the mended book

A mother's first evening without phones, two fights on a tablet, a master preparing at home: 384 presses with only the screen, all 27 tasks done.
Leafing lost the place for none of them; the game's place was lost once, by a check called from a page read ahead. What they still found, mended the same day:

- a rehearsed fight wrote a real evening; a check called from a page read ahead moved the game there;
- a face shown last week stood on the TV though the book said it was not there;
- on a phone the call to roll waited behind the word of a rest; the code of a hero stayed open after the phone had come;
- «Успех» stood over the words of the failure; a played step lost its «Сл 10» (a style of the shelf, again by its name);
- at home the pages hid the answers of all steps but the first, and the arrow keys stopped turning after a fold was opened;
- by a candle played steps were brown on brown and the leaf on the small table pale on pale;
- in a fight the keys moved for every notice, «Готово» meant two things, and a hit of nine points took nine presses (now seven);
- a number said aloud had no key to write it with and was not seen on the TV; a player's own hit die had nowhere to go;
- notes were not said to be kept and hard to find; a book prepared at home did not lie on top of the shelf; no way to begin the second evening from its page.

Found by reading the code once more: a number a hit die does not have (14 on a d8) was thrown over by the book in silence and spent the die; it is refused now.
Nothing in the chronicle begins an evening by default any more (`dm/journal.ts`), so a new caller cannot bring the old way back.

The full run found one more: with letters that came late (a slow tablet) a reloaded book lay a page before the one it was left at, and on WebKit its pages stayed
laid out for other letters. Both are mended, `late-letters.spec.ts` keeps them so.

Left as they are, and why: the order of steps in the books' own texts and the props missing from «Что понадобится сегодня» are the texts' matter; a filter of the
shelf by the number of evenings and a written retelling of the last evening are new features.

More decisions of this session: the first evening opens with the book's first look at its world, which its own words go on from in every book;
a condition lasts until it is taken off unless rounds are named; the printed memo is of the coming evening unless the whole book is chosen.

## Measured, evening one, every step (the note under the card included)

| Book and screen | Steps that did not fit | Now | Words that stood there before in the scene | Now |
| --- | --- | --- | --- | --- |
| thorn-abbey, 1024 × 768 | 84 % | 22 % | 71 % | 22 % |
| thorn-abbey, 1440 × 900 | 80 % | 17 % | 71 % | 24 % |
| lighthouse, 1024 × 768 | 83 % | 43 % | 46 % | 25 % |

## Checks

On the last build: 1447 units, types, ESLint, prettier, `context-budget` (0 over the hard limit), `table:floor`; 740 journeys in Chromium and on the iPad's
WebKit, 739 at the first run. The one left, `own-story.spec.ts:173` on the iPad, pressed 80 ms after a page of the pen had been drawn, while it was still
settling by a line, and missed the key; it passed 140 repeats, a hundred of them on a loaded machine. The run was made with a patient waiting time (40 s for
a look), as other work filled the machine.

New journeys: `leafing`, `late-letters`, `book-comfort`, `fight-comfort`, `comfort-found`; new units for the bag, the fate of a check, the truth, the game's
step and the far screen; pictures at 1440, 1280, 1024, 766 and 390 px, by day and by candle. No people have played it, and no real tablet or television was used.
