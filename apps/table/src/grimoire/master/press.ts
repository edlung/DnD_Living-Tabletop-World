import { classAction } from '../../dm/hero-class-ui.ts';
import { copyAction } from '../../dm/hero-copies.ts';
import { mendHero } from '../../dm/hero-health.ts';
import { nameAction } from '../../dm/hero-name-ui.ts';
import { pathAction } from '../../dm/path-ui.ts';
import { giveHandout } from '../../dm/hand-ui.ts';
import { eveningOn, journalOf, write } from '../../dm/journal.ts';
import { toggleFound } from '../../dm/path.ts';
import { placeOf } from '../../dm/place.ts';
import { rehearsing, setRehearsal } from '../../dm/rehearsal.ts';
import { show } from '../../link.ts';
import { atTable, chooseLevel, chosenLevel, chosenParty, pressParty } from '../../party.ts';
import { risesOwed } from '../../rises.ts';
import { risesOf } from '../../dm/hero-rise.ts';
import { activeFight, carryFight, rereadFights } from '../../dm/fight-store.ts';
import { beginAt } from './gather.ts';
import { printOnly } from '../../print/print.ts';
import { saveStateToFile } from '../../keep-file.ts';
import { setSound, soundOn } from '../../sound.ts';
import type { Campaign } from '../../data.ts';
import { chapterAt, openAnew, type Desk, type Tab, type Tool } from './desk.ts';
import { waitsForThrow } from './check.ts';
import { pressBag } from './bag.ts';
import { pressGuest } from './guest.ts';
import { forgetHints, learn } from './hints.ts';
import { setLetters } from './letters.ts';
import { pressMade } from './made.ts';
import { pressPast } from './past.ts';
import { pressWorld } from './world.ts';

/** The presses of the table's shared parts; true when the book is to be drawn again. */
export function pressShared(campaign: Campaign, act: string, target: HTMLElement): boolean {
  // The slips of a name and a class open over the book and draw it anew by themselves.
  nameAction(campaign, act, target);
  classAction(campaign, act, target);
  return pathAction(campaign, act, target) || copyAction(campaign, act, target);
}

/** Who sits at the table and how high they stand: the whole book is opened anew over it. */
export function pressTable(campaign: Campaign, act: string, data: DOMStringMap): boolean {
  if (act === 'party') {
    pressParty(campaign, data);
    carryFight(campaign, chosenParty(campaign));
  } else if (act === 'level') {
    const was = chosenLevel(campaign);
    chooseLevel(campaign, Number(data['to'] ?? 0) || was + Number(data['delta'] ?? 0));
    const now = chosenLevel(campaign);
    // Written into the evening that goes on, and out of it when the master thinks again.
    const [up, high] = now > was ? ['', now] : ['-', was];
    if (now !== was)
      write(
        campaign,
        'note',
        `${up ? 'Назад: герои снова' : 'Герои поднялись:'} ${String(now)}-й уровень`,
        {
          bright: `${up}up:герои поднялись на ${String(high)}-й уровень`,
        },
      );
    const wait = atTable(campaign).heroes.some(
      (hero) => risesOwed(hero.sheet, risesOf(campaign, hero.key)).length,
    );
    openAnew(
      `Герои ${now < was ? 'снова ' : ''}на ${String(now)}-м уровне.${now > was && wait ? ' Теперь каждый выбирает, чем вырос: телефон спросит сам.' : ''}`,
      true,
    );
    return true;
  } else return false;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  return true;
}

/**
 * The presses that only turn the book's own leaves: a page chosen, a person opened, a note put
 * away. True when the book is to be drawn again, null when the press is not one of these.
 */
export function pressLeaf(
  desk: Desk,
  act: string,
  data: DOMStringMap,
  say: (text: string) => void,
): boolean | null {
  const { ui, campaign } = desk;
  const right = (tab: Tab, more: Partial<typeof ui>) => {
    Object.assign(ui, { side: 'r', tab, ...more });
    return true;
  };
  const land =
    pressWorld(desk, act, data) ??
    pressGuest(desk, act, data, say) ??
    pressPast(desk, act, data, say) ??
    pressMade(desk, act, data);
  if (land !== null) return land;
  switch (act) {
    case 'g-side':
      ui.side = data['side'] === 'r' ? 'r' : 'l';
      return true;
    case 'g-item':
      Object.assign(ui, { item: Number(data['i'] ?? 0), tool: null, draft: null });
      Object.assign(ui, { dice: false, side: 'r' });
      return true;
    case 'g-tool': {
      const tool = data['tool'] ?? '';
      // The tray lies over any page: what is open under it stays open.
      if (tool === 'dice') {
        ui.dice = !ui.dice;
        return true;
      }
      // The seal of a fight that goes on leads to its field, not to the words before it.
      const war = tool === 'fight' ? activeFight(campaign, null) : null;
      if (war) return right('story', { fight: war.encounter, tool: null, side: 'l' });
      // A check of the table's own that is put away is not wanted any more.
      if (ui.tool === 'check') desk.drafts.delete('');
      const at = desk.leaves.findIndex((x) => x.kind === 'chapter' && x.chapter === ui.evening);
      if (ui.tab === 'contents' && at >= 0 && ui.evening !== chapterAt(desk))
        Object.assign(ui, { index: at, sub: 0, item: null });
      ui.tool = tool === '' || ui.tool === tool ? null : (tool as Tool);
      ui.dice = false;
      ui.tab = 'story';
      ui.side = 'r';
      ui.draft = null;
      // A check somebody has still to throw for waits under its seal; one that is over gives way.
      if (tool === 'check' && !waitsForThrow(ui.asked)) ui.asked = null;
      return true;
    }
    case 'g-to-scene':
      // The fight goes on under the page: «К бою» stands at its head.
      Object.assign(ui, { fight: null, tab: 'story', tool: null, side: 'l' });
      return true;
    case 'g-to-war':
      return right('story', { fight: data['key'] ?? null, tool: null, draft: null, side: 'l' });
    case 'g-own-war':
      ui.ownWar = data['own'] === '1';
      return true;
    case 'g-found':
      toggleFound(campaign, data['key'] ?? '');
      return true;
    case 'g-gift':
      return right('story', { gift: data['key'] ?? null, tool: 'give' });
    case 'g-hand':
      void giveHandout(campaign, data['hero'] ?? '', data['key'] ?? '').then(say);
      return false;
    case 'g-war-look':
      ui.ownWar = false;
      ui.draft = {
        from: data['key'] ?? '',
        way: { kind: 'skill', skill: 'perception' },
        dc: 12,
        heroes: [],
      };
      return true;
    case 'g-evening':
      ui.evening = Number(data['n'] ?? 1);
      ui.side = 'r';
      return true;
    case 'g-person':
      return right('people', { person: data['key'] ?? null, passer: null });
    case 'g-passer':
      return right('people', { passer: Number(data['n'] ?? 0) });
    case 'g-find':
      return right('finds', { find: data['key'] ?? null });
    case 'g-print':
      printOnly(campaign.id, data['part'] === 'chronicle' ? 'chronicle' : 'handouts');
      location.hash = `print-${campaign.id}`;
      return false;
    case 'g-mend': {
      const hero = campaign.heroes.find((x) => x.key === data['hero']);
      const field = document.querySelector<HTMLInputElement>('.grimoire .mend-row [name="by"]');
      const n = Math.max(0, Math.min(999, Math.round(Number(field?.value ?? 0))));
      if (!hero || !field || !n) {
        field?.focus();
        return false;
      }
      const { hp, max } = mendHero(campaign, hero, n * Number(data['by'] ?? 1));
      field.value = '';
      const hurt = Number(data['by'] ?? 1) < 0;
      write(
        campaign,
        'note',
        `${hero.name}: ${hurt ? 'урон' : 'лечение'} ${String(n)}, хиты ${String(hp)} из ${String(max)}`,
        { begins: false },
      );
      say(`${hero.name}: хиты ${String(hp)} из ${String(max)}.`);
      return true;
    }
    case 'g-coins':
    case 'g-bag-off':
    case 'g-bag-send':
    case 'g-hitdie':
      return pressBag(desk, act, data, say);
    case 'g-hero':
      return right('heroes', { hero: data['key'] ?? null });
    case 'g-own': {
      const field = document.querySelector<HTMLInputElement>('.grimoire #own');
      const text = field?.value.trim() ?? '';
      if (field && text) {
        write(campaign, 'note', text, { begins: eveningOn(journalOf(campaign)) });
        field.value = '';
      }
      return true;
    }
    case 'g-practice': {
      const on = !rehearsing(campaign.id);
      setRehearsal(campaign.id, on);
      if (!on) {
        // The page as it lay before the rehearsal, and the cover back on the table.
        const was = placeOf(campaign, desk.leaves, 'story');
        rereadFights(campaign);
        desk.drafts.clear();
        Object.assign(ui, { index: was ?? ui.index, sub: 0, item: null, tab: 'gather' });
        Object.assign(ui, { fight: null, tool: null, asked: null, draft: null, before: null });
        show(campaign.id, { kind: 'cover' });
      } else {
        // It begins where the evening will.
        Object.assign(ui, { index: beginAt(desk), sub: 0, item: null, tab: 'story', tool: null });
        ui.placed = false;
      }
      say(
        on
          ? 'Репетиция. Кладите на стол что угодно: вечер не начнётся, в летопись ничего не попадёт.'
          : 'Репетиция окончена. Книга лежит так, как лежала до неё.',
      );
      return true;
    }
    case 'g-sound':
      setSound(!soundOn());
      return true;
    case 'g-save':
      saveStateToFile();
      say(
        'Игра сохранена в файл «стол», он в загрузках браузера: летопись, заметки, герои и бои всех книг. Открыть его на другом устройстве можно в ящике под полкой.',
      );
      return true;
    case 'g-letters':
      setLetters(Number(data['size'] ?? 1));
      return true;
    case 'g-hint-off':
      learn(data['hint'] ?? '');
      return true;
    case 'g-hints-back':
      forgetHints();
      say('Пометки снова ждут на полях.');
      return true;
    default:
      return null;
  }
}
