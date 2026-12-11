import { chooseLevel, chosenLevel, pressParty } from '../party.ts';
import { dress, groupWords, type Campaign } from '../data.ts';
import { DiceStage } from '../dice-stage.ts';
import { setSound, soundOn } from '../sound.ts';
import { h, icon, must, raw } from '../html.ts';
import { current, onRoll, show, showBookOnNativeTv, tvAnswers, type TvView } from '../link.ts';
import { listenRoom } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { mountTv, type TvHandle } from '../tv/screen.ts';
import { heroesSpread, peopleSpread, worldSpread } from './atlas.ts';
import { personCard } from './cards.ts';
import { callOnTv, castView } from './call.ts';
import { bindBoardDrag } from './fight-drag.ts';
import { acceptRoll, fightHeard, fightStatus } from './fight-heard.ts';
import { fightAction, fightSheetOf, fightSpread, startFight, useRoller } from './fight.ts';
import { type After, afterPress, redrawSheet, showTurn } from './fight-view.ts';
import { BOOKMARKS, chapterOfLeaf, leavesOf, type Leaf, type SpreadView } from './leaves.ts';
import { bindMonitor, monitorMarkup } from './monitor.ts';
import { watchMore } from './more-below.ts';
import { bindPhones } from './phones.ts';
import { openFind } from './find-ui.ts';
import { marginMarkup, openNoteEditor } from './margin.ts';
import { showBigCode } from './big-code.ts';
import { bindJournal } from './journal-ui.ts';
import { keepPlace, placeOf } from './place.ts';
import { drawBack, storyPlace, storyTarget } from './back.ts';
import { checkAt, heardRoll } from './heard-roll.ts';
import { bindRoom } from './room.ts';
import { pathAction, redrawMark } from './path-ui.ts';
import { copyAction, heroCopies } from './hero-copies.ts';
import { keepAwake } from '../awake.ts';
import { saveStateToFile } from '../keep-file.ts';
import { cluesSpread, pickRumour, referenceSpread } from './notes.ts';
import { chapterSpread, contentsSpread, endingSpread, sceneSpread, titleSpread } from './story.ts';
import { showStepNow, stepAction } from './script.ts';
import { Tray, trayMarkup } from './tray.ts';

/**
 * The DM's book (docs/OFFLINE_TABLE_PLAN.md §2): an open book on the table, bound in the campaign's
 * materials, turned by spreads; bookmarks on its edge, the ribbon where the evening stopped, the
 * dice tray at its foot and the TV in its corner.
 */
export function mountBook(host: HTMLElement, campaign: Campaign): () => void {
  const leaves = leavesOf(campaign);
  const last = leaves.length - 1;
  let index = placeOf(campaign, leaves, 'page') ?? 0;
  let ribbon = placeOf(campaign, leaves, 'ribbon');

  const faceSwitch = h`<span class="face-switch" role="group" aria-label="Страница"><button type="button" data-act="face" data-face="left">Читать</button><button type="button" data-act="face" data-face="right">Стол</button></span>`;
  // Everything the DM works with sits in the book: the running heads on the pages, the contents
  // among the bookmarks, the ribbon to go back to, the dice, the sound and the TV in the binding's
  // lower margin.
  host.innerHTML = h`<div class="dm" data-face="left">
    <main class="desk">
      <div class="book">
        <div class="spread">
          <section class="page left">
            <header class="running"><a class="dm-home" href="#start" aria-label="К выбору книги">${icon('left')}<span>Полка</span></a><span class="dm-campaign">${campaign.title}${groupWords(campaign) ? ` · ${groupWords(campaign)}` : ''}</span><span class="dm-running is-narrow"></span></header>
            <div class="page-body" tabindex="0" role="region" aria-label="Левая страница"></div>
            <footer class="folio"><button type="button" class="turn" data-act="prev" aria-label="Назад">${icon('left')}</button>${faceSwitch}<button type="button" class="folio-note" data-act="note" title="Заметка на полях этой страницы">${icon('pen')}<span>Заметка</span></button><span class="folio-n"></span></footer>
          </section>
          <section class="page right">
            <header class="running"><span class="dm-running"></span></header>
            <div class="page-body" tabindex="0" role="region" aria-label="Правая страница"></div><div class="card-layer" hidden></div>
            <footer class="folio"><span class="folio-n"></span>${faceSwitch}<button type="button" class="turn" data-act="next" aria-label="Дальше">${icon('right')}</button></footer>
          </section>
          <div class="sheet-layer" hidden></div>
          <span class="ribbon-mark" hidden></span>
          <button type="button" class="ribbon-tail" data-act="to-ribbon" hidden title="К ленте" aria-label="К ленте: страница, где остановились"></button>
          ${raw(trayMarkup(campaign.ui, h`<button type="button" class="tray-sound" data-act="sound" aria-pressed="true" aria-label="Звук кубиков">${icon('sound')}</button>${raw(monitorMarkup())}`.text))}
        </div>
        <nav class="bookmarks" aria-label="Закладки">
          <button type="button" class="bookmark is-contents" data-act="contents" title="Оглавление" aria-label="Оглавление">${icon('list')}<span>Оглавление</span></button>
          <button type="button" class="bookmark is-contents is-search" data-act="search" title="Поиск по книге (клавиша /)" aria-label="Поиск по книге">${icon('search')}<span>Поиск</span></button>
          <button type="button" class="bookmark is-contents is-journal" data-act="journal" title="Журнал вечеров" aria-label="Журнал вечеров">${icon('scroll')}<span>Журнал</span></button>
          ${BOOKMARKS.map(
            (
              b,
            ) => h`<button type="button" class="bookmark" data-act="part" data-part="${b.id}" title="${b.label}" aria-label="${b.label}">
            ${campaign.materials[b.material] ? h`<img src="${campaign.materials[b.material] ?? ''}" alt="" />` : ''}<span>${b.label}</span></button>`,
          )}
          <button type="button" class="bookmark is-contents is-room" data-act="night" aria-pressed="false" aria-label="Ночь" title="Ночная страница: тёмная бумага для полутёмной комнаты">${icon('moon')}<span>Ночь</span></button>
          <button type="button" class="bookmark is-contents is-room" data-act="type" aria-pressed="false" aria-label="Шрифт" title="Крупный шрифт на страницах">${raw('<b class="bm-glyph" aria-hidden="true">Aa</b>')}<span>Шрифт</span></button></nav>
      </div>
    </main>
    <div class="toasts" aria-live="polite"></div>
    <div class="pip" hidden><div class="pip-tv"></div><div class="pip-bar"><span>Так видит стол</span>
      <button type="button" data-act="tv-here">${icon('full')}<span>Развернуть</span></button><button type="button" data-act="pip-close" aria-label="Скрыть">${icon('close')}</button></div></div>
    <div class="tv-here" hidden></div>
  </div>`.text;

  const dm = must<HTMLElement>(host, '.dm');
  dress(dm, campaign);
  const leftBody = must<HTMLElement>(dm, '.page.left .page-body');
  const rightBody = must<HTMLElement>(dm, '.page.right .page-body');
  const cardLayer = must<HTMLElement>(dm, '.card-layer');
  const sheetLayer = must<HTMLElement>(dm, '.sheet-layer');
  const toasts = must<HTMLElement>(dm, '.toasts');
  const pip = must<HTMLElement>(dm, '.pip');
  const tvHere = must<HTMLElement>(dm, '.tv-here');
  const privateDice = new DiceStage(dm, { campaign: () => campaign.id, who: 'Только вам' });
  const tray = new Tray(must<HTMLElement>(dm, '.tray'), campaign, privateDice);
  // The fight's rolls are the DM's own, thrown briefly and kept in the tray's log (ADR 0078 §2).
  useRoller((spec) => tray.throw(spec, 'self', 1400));
  const cleanups: (() => void)[] = [watchMore(dm)];

  const toast = (text: string, action?: { label: string; run: () => void }) => {
    const item = document.createElement('div');
    item.className = 'toast';
    item.innerHTML =
      h`<span>${text}</span>${action ? h`<button type="button">${action.label}</button>` : ''}`.text;
    item.querySelector('button')?.addEventListener('click', () => {
      action?.run();
      item.remove();
    });
    toasts.append(item);
    window.setTimeout(() => {
      item.remove();
    }, 6000);
  };

  // The TV in this tab, and the corner preview while no TV window answers.
  let here: TvHandle | null = null;
  let corner: TvHandle | null = null;
  let pipTimer = 0;
  const openHere = () => {
    pip.hidden = true;
    tvHere.hidden = false;
    here ??= mountTv(tvHere, campaign.id, { embedded: true, onClose: closeHere });
  };
  const closeHere = () => {
    here?.destroy();
    here = null;
    tvHere.hidden = true;
  };
  const preview = (ms: number) => {
    if (tvAnswers(campaign.id) || here) return null;
    pip.hidden = false;
    corner ??= mountTv(must<HTMLElement>(pip, '.pip-tv'), campaign.id, {
      embedded: true,
      listenRolls: false,
    });
    window.clearTimeout(pipTimer);
    pipTimer = window.setTimeout(() => {
      pip.hidden = true;
    }, ms);
    return corner;
  };
  // The players' phones on the TV's miniature (offline Stage 1350).
  const phones = bindPhones(dm, campaign, toast);
  // The night page, the large type and the table's sound (offline Stage 1390).
  cleanups.push(bindRoom(dm, campaign));
  const journal = bindJournal(dm, campaign, leaves, toast, () => {
    go(index);
  });
  cleanups.push(
    // The book stays awake while it is open in front (offline Stage 1360).
    keepAwake(),
    onRoll(campaign.id, (roll) => {
      preview(9000)?.roll(
        roll.result,
        roll.who ? { who: roll.who, title: roll.title ?? roll.result.label } : undefined,
      );
    }),
    bindMonitor(dm, campaign, { here: () => placeHere(), openHere, toast }),
    // Players' rolls from their phones (ADR 0077), thrown on the TV like the DM's public rolls; in
    // a fight a hero's attack and damage wait on the sheet, and the heroes' hit points come in
    // (ADR 0078).
    listenRoom(tableRoom(campaign.id), campaign.id, {
      roll: (heard) => {
        if (!acceptRoll(campaign, heard, toast)) return;
        if (fightHeard(campaign, heard)) redrawFight('slip');
        // The roll in the DM's words, against the open scene's difficulty (playtest finding 11).
        toast(heardRoll(dm, tray, heard, checkAt(campaign, leafAt(index))));
      },
      status: {
        heroes: campaign.heroes.map((hero) => hero.key),
        take: (status, device) => {
          phones.heard(status.hero, device);
          if (fightStatus(campaign, status)) redrawFight();
        },
      },
      link: phones.link,
      pause: phones.pause,
      kept: heroCopies(campaign),
    }),
    phones.stop,
    journal.stop,
  );

  const leafAt = (i: number): Leaf => leaves[i] ?? { kind: 'title' };
  const placeHere = (): string | null => {
    const n = chapterOfLeaf(leafAt(index));
    const chapter = campaign.chapters.find((c) => c.number === n);
    const leaf = leafAt(index);
    return leaf.kind === 'scene'
      ? (chapter?.pages[leaf.page]?.place ?? null)
      : (chapter?.place ?? null);
  };

  const spreadOf = (leaf: Leaf): SpreadView => {
    switch (leaf.kind) {
      case 'title':
        return titleSpread(campaign, leaves);
      case 'contents':
        return contentsSpread(
          campaign,
          leaves,
          ribbon === null ? null : chapterOfLeaf(leafAt(ribbon)),
        );
      case 'chapter':
        return chapterSpread(campaign, leaf.chapter, leaves);
      case 'scene':
        return sceneSpread(campaign, leaf.chapter, leaf.page);
      case 'ending':
        return endingSpread(campaign, leaf.chapter, leaves);
      case 'world':
        return worldSpread(campaign, placeHere());
      case 'people':
        return peopleSpread(campaign, leaf.index);
      case 'heroes':
        return heroesSpread(campaign, leaf.index);
      case 'fight':
        return fightSpread(campaign, leaf.encounter);
      case 'clues':
        return cluesSpread(campaign);
      case 'reference':
        return referenceSpread(campaign, leaf.rules);
    }
  };

  const go = (next: number, turn: 'forward' | 'back' | 'jump' = 'jump') => {
    index = Math.max(0, Math.min(last, next));
    keepPlace(campaign, leaves, 'page', index);
    const leaf = leafAt(index);
    const view = spreadOf(leaf);
    // The DM's note on this spread, at the top of the left page (offline Stage 1370).
    // …and, on a scene, the evening's pace; the story's spreads go into the log (offline Stage 1380).
    leftBody.innerHTML = marginMarkup(campaign, leaf) + journal.visit(leaf) + view.left.text;
    rightBody.innerHTML = view.right.text;
    // A started fight is one sheet across the book (ADR 0078 §1).
    sheetLayer.innerHTML = view.sheet?.text ?? '';
    sheetLayer.hidden = !view.sheet;
    drawBack(campaign, leaves, index, leftBody);
    showTurn(sheetLayer);
    must<HTMLElement>(dm, '.spread').classList.toggle('is-sheet', Boolean(view.sheet));
    leftBody.scrollTop = rightBody.scrollTop = 0;
    showStepNow(leftBody);
    cardLayer.hidden = true;
    for (const head of dm.querySelectorAll<HTMLElement>('.dm-running'))
      head.textContent = view.head;
    const [leftN, rightN] = dm.querySelectorAll<HTMLElement>('.folio-n');
    if (leftN) leftN.textContent = String(index * 2 + 1);
    if (rightN) rightN.textContent = String(index * 2 + 2);
    must<HTMLElement>(dm, '[data-act="prev"]').toggleAttribute('disabled', index === 0);
    must<HTMLElement>(dm, '[data-act="next"]').toggleAttribute('disabled', index === last);
    for (const mark of dm.querySelectorAll<HTMLElement>('.bookmark')) {
      const part = BOOKMARKS.find((b) => b.id === mark.dataset['part']);
      const open = mark.dataset['act'] === 'contents' ? leaf.kind === 'contents' : part?.test(leaf);
      mark.classList.toggle('is-open', open ?? false);
    }
    must<HTMLElement>(dm, '.ribbon-mark').hidden = ribbon !== index;
    must<HTMLElement>(dm, '[data-act="to-ribbon"]').hidden = ribbon === null || ribbon === index;
    const spread = must<HTMLElement>(dm, '.spread');
    spread.classList.remove('turn-forward', 'turn-back', 'turn-jump');
    // Read the layout so the turn's animation starts again.
    spread.getBoundingClientRect();
    spread.classList.add(`turn-${turn}`);
  };

  function redrawFight(after: After = 'keep'): void {
    const leaf = leafAt(index);
    if (leaf.kind !== 'fight') return;
    const sheet = fightSheetOf(campaign, leaf.encounter);
    if (sheet === null) {
      // Before the start: the right page with the board as it is now.
      rightBody.innerHTML = fightSpread(campaign, leaf.encounter).right.text;
      return;
    }
    // Drawn again in place: the slip and a narrow sheet keep their scroll (`fight-view.ts`).
    redrawSheet(sheetLayer, sheet, after);
    showTurn(sheetLayer);
  }
  bindBoardDrag(campaign, dm, redrawFight);

  const cast = (view: TvView, button: HTMLElement | null) => {
    show(campaign.id, castView(campaign, view, toast));
    button?.classList.add('is-sent');
    window.setTimeout(() => button?.classList.remove('is-sent'), 1200);
    preview(4500);
  };

  const onClick = (event: MouseEvent) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-act]');
    if (!target || !dm.contains(target)) return;
    const act = target.dataset['act'] ?? '';
    if (stepAction(campaign, act, target)) return;
    if (pathAction(campaign, act, target)) {
      redrawMark([leftBody, rightBody], target, () => {
        go(index);
      });
      return;
    }
    if (copyAction(campaign, act, target)) {
      go(index);
      return;
    }
    if (act.startsWith('fight-')) {
      const done = fightAction(campaign, target);
      if (done === 'redraw') redrawFight(afterPress(target));
      // A summary closed: back to the scene the fight came from (playtest finding 6).
      if (done === 'page')
        go(act === 'fight-close' ? (storyPlace(campaign, leaves) ?? index) : index);
      if (done) return;
    }
    switch (act) {
      case 'go':
        go(Number(target.dataset['to'] ?? 0));
        break;
      case 'prev':
        go(index - 1, 'back');
        break;
      case 'next':
      case 'step-next':
        go(index + 1, 'forward');
        break;
      case 'contents':
        go(1);
        break;
      case 'search':
        openFind(
          dm,
          campaign,
          leaves,
          (n) => {
            go(n);
          },
          target,
        );
        break;
      case 'save-state':
        saveStateToFile();
        toast('Состояние стола сохранено в файл.');
        go(index);
        break;
      case 'journal':
        journal.open(target);
        break;
      case 'pace-reset':
      case 'evening-start':
      case 'evening-end':
        journal.press(act, leafAt(index), index);
        ribbon = placeOf(campaign, leaves, 'ribbon');
        go(index);
        break;
      case 'note':
        openNoteEditor(
          dm,
          campaign,
          leafAt(index),
          () => {
            go(index);
          },
          target,
        );
        break;
      case 'part': {
        const part = BOOKMARKS.find((b) => b.id === target.dataset['part']);
        if (!part) break;
        if (part.id === 'story') go(storyTarget(campaign, leaves, index, ribbon));
        else go(leaves.findIndex(part.test));
        break;
      }
      case 'party': {
        // Another party size, or a hero in or out: the book opens again with that table's fights.
        pressParty(campaign, target.dataset);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        break;
      }
      case 'level': {
        // Another level, by a step or named («Поднять уровень стола до N»): sheets and codes follow.
        const to = Number(target.dataset['to'] ?? 0);
        chooseLevel(campaign, to || chosenLevel(campaign) + Number(target.dataset['delta'] ?? 0));
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        break;
      }
      case 'go-fight':
        go(leaves.findIndex((l) => l.kind === 'fight' && l.encounter === target.dataset['key']));
        break;
      case 'start-fight':
        startFight(campaign, target.dataset['key'] ?? '');
        go(leaves.findIndex((l) => l.kind === 'fight' && l.encounter === target.dataset['key']));
        preview(4500);
        break;
      case 'cast':
        cast(JSON.parse(target.dataset['view'] ?? '{"kind":"cover"}') as TvView, target);
        break;
      case 'qr-big':
        showBigCode(dm, target);
        break;
      case 'person': {
        const person = campaign.people.find((p) => p.key === target.dataset['key']);
        if (!person) break;
        cardLayer.innerHTML = personCard(person, true).text;
        cardLayer.hidden = false;
        cardLayer.scrollTop = 0;
        dm.dataset['face'] = 'right';
        break;
      }
      case 'close-card':
        cardLayer.hidden = true;
        break;
      case 'clue': {
        go(leaves.findIndex((l) => l.kind === 'clues'));
        const found = dm.querySelector<HTMLElement>(
          `#clue-${CSS.escape(target.dataset['key'] ?? '')}`,
        );
        dm.dataset['face'] = 'left';
        found?.scrollIntoView({ block: 'center' });
        found?.classList.add('is-flash');
        break;
      }
      case 'roll':
        tray.fromFormula(
          target.dataset['formula'] ?? '1к20',
          target.dataset['label'] ?? 'Бросок',
          'self',
        );
        break;
      case 'call':
        if (callOnTv(campaign.id, target.dataset)) preview(4500);
        break;
      case 'ribbon':
        keepPlace(campaign, leaves, 'ribbon', (ribbon = index));
        go(index);
        toast('Лента заложена: в следующий раз книга откроется здесь.');
        break;
      case 'to-ribbon':
        if (ribbon !== null) go(ribbon);
        break;
      case 'rumour':
        pickRumour(dm);
        break;
      case 'sound':
        setSound(!soundOn());
        target.setAttribute('aria-pressed', String(soundOn()));
        target.innerHTML = icon(soundOn() ? 'sound' : 'mute').text;
        break;
      case 'face':
        dm.dataset['face'] = target.dataset['face'] ?? 'left';
        break;
      case 'tv-here':
        openHere();
        break;
      case 'pip-close':
        pip.hidden = true;
        break;
    }
  };
  const onKey = (event: KeyboardEvent) => {
    if (here || (event.target as Element).closest('input, textarea, select')) return;
    if (event.key === '/' && !dm.querySelector('.book-overlay')) {
      event.preventDefault();
      openFind(
        dm,
        campaign,
        leaves,
        (n) => {
          go(n);
        },
        null,
      );
      return;
    }
    if (event.key === 'ArrowRight' || event.key === 'PageDown') go(index + 1, 'forward');
    if (event.key === 'ArrowLeft' || event.key === 'PageUp') go(index - 1, 'back');
  };
  dm.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  const soundButton = must<HTMLElement>(dm, '[data-act="sound"]');
  soundButton.setAttribute('aria-pressed', String(soundOn()));
  soundButton.innerHTML = icon(soundOn() ? 'sound' : 'mute').text;
  privateDice.warm();
  go(index);
  // A TV still showing another book's picture turns to this book's cover.
  if (!current(campaign.id)) show(campaign.id, { kind: 'cover' });
  // In LTW DM on an iPad the external screen shows this book's TV screen.
  showBookOnNativeTv(campaign.id);

  return () => {
    for (const cleanup of cleanups) cleanup();
    window.removeEventListener('keydown', onKey);
    window.clearTimeout(pipTimer);
    here?.destroy();
    corner?.destroy();
  };
}
