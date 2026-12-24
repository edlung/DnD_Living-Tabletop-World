import { dress, type Campaign, type Hero } from '../data.ts';
import { setSound, soundOn } from '../sound.ts';
import { h, icon, must, raw, store, type Html } from '../html.ts';
import { parse, roll, type RollSpec, type Sides } from '../roll.ts';
import { level, weaponRoll } from '../sheet.ts';
import { WEAPONS, signed } from '../words.ts';
import { closeThrow, openThrow } from './throw.ts';
import { cardLevel } from '../levels.ts';
import { grownTo } from '../risen.ts';
import { pendingDamage, hurtReceipts } from './card-hurt.ts';
import { noDice, requestStatus } from './card-hand.ts';
import { bindCardLink } from './card-link.ts';
import { listenCards } from '../remote/relay.ts';
import { GROWTH_WORD } from '../remote/growth.ts';
import { deathSave } from '../fight/rules.ts';
import { NO_SAVES, settled } from './death.ts';
import { joinedRoom, sendsToTv, setSendsToTv } from '../remote/room.ts';
import { bindComfort } from './card-comfort.ts';
import { cardRoll } from './card-roll.ts';
import { keepAwake } from '../awake.ts';
import { takeDamage, type Kept } from './hero-state.ts';
import { bindKeep } from './card-keep.ts';
import { thisDevice } from './device.ts';
import { callHero, levelLed, tableHeard, withClassWord } from './card-table.ts';
import { bindJumps } from './card-jumps.ts';
import { bring } from './card-steady.ts';
import { bindTell } from './card-tell.ts';
import { givenName } from '../hero-names.ts';
import { critNote, keptD20, survivor } from './subclass.ts';
import { caption, lastRoll, THROW_HOLD_MS } from './card-last.ts';
import { askPause } from './card-pause.ts';
import { bindGrowth } from './card-growth.ts';
import { paintCast, turnSlot } from './card-cast.ts';
import { damageNow, heardAttack, paintCrit } from './card-crit.ts';
import { bindFocus } from './card-focus.ts';
import { masteryOf } from './mastery.ts';
import { OWN_WORD, ownHeard } from './card-own.ts';
import { bindRise, RISE_WORD, risesHeard } from './card-rise.ts';

/**
 * The player's screen (docs/OFFLINE_TABLE_PLAN.md §5): the hero's card in the campaign's style on
 * the player's own phone. Everything rolls with a press — the background dims and the obsidian
 * dice fall across the card. Hit points and spent spell slots stay on this phone; at 0 hit points
 * the card keeps death saving throws, and the hero's status goes to the table's book (ADR 0078).
 * Offline Stage 1350 added hit points by a number with temporary ones, the class features with
 * their uses, both rests with Hit Point Dice, Heroic Inspiration and the table's link in words.
 */

export const SIDES: readonly Sides[] = [4, 6, 8, 10, 12, 20, 100];

/** «Пауза» (offline Stage 1360): a call to the book without a name, only when the phone joined a room. */
export function pauseButton(campaign: Campaign): Html {
  if (!joinedRoom(campaign.id)) return raw('');
  return h`<button type="button" class="tool is-named ask-pause" data-p="sheet" data-sheet="pause" aria-label="Попросить паузу" title="Попросить паузу">${icon('pause')}<span>Пауза</span></button>`;
}

/** «На ТВ» on the card (ADR 0077): only when the phone joined a table's room. */
export function tvToggle(campaign: Campaign): Html {
  if (!joinedRoom(campaign.id)) return raw('');
  const on = sendsToTv(campaign.id);
  return h`<button type="button" class="tool to-tv" data-p="totv" aria-pressed="${String(on)}" title="${on ? 'Броски видны на телевизоре' : 'Броски только на этом телефоне'}">${icon('tv')}<span>На стол</span><i class="link-dot" aria-hidden="true"></i></button>`;
}

/** How a card is drawn: the hero, what the phone keeps, the lowest level it may go down to. */
export type CardFace = (campaign: Campaign, hero: Hero, kept: Kept, lowest: number) => Html;

/** The attacks of a hero's weapons, a press each for the blow and its damage. */
export function attacksPanel(hero: Hero): Html {
  const s = hero.sheet;
  return h`<section class="panel attacks" data-part="attacks"><h2>Атаки</h2><p class="attacks-down" role="note">Хиты на нуле: герой без сознания и не атакует.</p>${(s.attacksPerAction ?? 1) > 1 ? h`<p class="muted attacks-note">Атак за одно действие «Атака»: ${s.attacksPerAction ?? 1}</p>` : ''}<div class="weapons">${hero.weapons.map(
    (w) => {
      const r = weaponRoll(s, w.id);
      const weapon = WEAPONS[w.id];
      if (!r || !weapon) return raw('');
      const skill = masteryOf(s, w.id);
      return h`<article class="weapon">${w.art ? h`<img src="${w.art.src}" alt="" />` : ''}<div><h3>${weapon.name}</h3><p>${weapon.ranged ? 'дальнобойное' : 'рукопашное'} · ${weapon.type}</p>${skill ? h`<p class="mastery"><b>${skill.name}:</b> ${skill.text}</p>` : ''}</div>
        <button type="button" class="roll-pill" data-combat data-p="roll" data-formula="1к20${signed(r.attack).replace('−', '-')}" data-label="${weapon.name}: атака" data-d20="1">Атака ${signed(r.attack)}</button>
        <button type="button" class="roll-pill is-damage" data-combat data-p="roll" data-formula="${r.damage.replace('−', '-')}" data-label="${weapon.name}: урон">Урон ${r.damage}</button></article>`;
    },
  )}</div></section>`;
}

export function mountPlayer(
  host: HTMLElement,
  campaign: Campaign,
  written: Hero,
  from: number,
  face: CardFace,
): () => void {
  // The hero's level: the code's or the table's, or what the player set on this phone, never below
  // the campaign's own (offline Stage 1310).
  const printed = level(written.sheet);
  const levelKey = `herolevel:${campaign.id}:${written.key}`;
  const { lowest, at } = cardLevel(
    printed,
    from,
    store.get<number | null>(levelKey, null),
    !!joinedRoom(campaign.id) && levelLed(campaign.id),
  );
  // The name the table gave the hero, from its QR code or the DM's book (offline Stage 1490).
  const key = `hero:${campaign.id}:${written.key}`;
  const had = store.get<Kept | null>(key, null);
  const hero: Hero = {
    ...grownTo(written, at, had?.rises),
    name: givenName(campaign.id, written.key) ?? written.name,
  };
  const max = hero.sheet.hitPoints.max;
  const gentle = campaign.noDeathSaves === true;
  const untouched: Kept = { hp: max, slots: [], max };
  const found = had ?? untouched;
  let kept: Kept =
    found.max === undefined || found.max === max
      ? { ...found, max }
      : { ...found, hp: Math.max(0, Math.min(max, found.hp + max - found.max)), max };
  store.set(key, kept);
  store.set(`lastlevel:${campaign.id}:${hero.key}`, at);
  let mode: 'advantage' | 'disadvantage' | null = null;
  host.innerHTML = h`<div class="player">${face(campaign, hero, kept, lowest)}</div>`.text;
  const root = must<HTMLElement>(host, '.player');
  dress(root, campaign);
  // The hero's copy in the table's book (offline Stage 1440, ADR 0088).
  const keep = bindKeep({
    root,
    campaign: campaign.id,
    hero: hero.key,
    level: at,
    levelKey,
    stateKey: key,
    untouched,
    had,
    kept: () => kept,
    adopt: (next) => {
      kept = next;
      store.set(key, next);
    },
  });
  const save = (next: Kept) => {
    kept = settled(next, gentle);
    store.set(key, kept);
    keep.changed();
  };
  // The hero's path and the word given to each companion (ADR 0114).
  const growth = bindGrowth({ root, campaign, hero: hero.key, level: at });
  const link = bindCardLink(
    root,
    campaign.id,
    () => ({
      v: 1,
      campaign: campaign.id,
      hero: hero.key,
      hp: kept.hp,
      temp: kept.temp ?? 0,
      max,
      saves: kept.saves ?? NO_SAVES,
      device: thisDevice(),
      ...requestStatus(campaign.id, hero.key),
      pending: pendingDamage(campaign.id, hero.key),
      receipts: hurtReceipts(campaign.id, hero.key),
      sentAt: Date.now(),
    }),
    () => {
      keep.linked();
      growth.linked();
    },
  );
  const showLast = lastRoll(root);
  const throwRoll = (spec: RollSpec, combat = false, askId?: string) => {
    const { title, kind } = caption(spec.label);
    const who = kind ? `${hero.name} · ${kind}` : hero.name;
    const result = roll(spec);
    const note = critNote(hero.sheet, spec.label, result);
    heardAttack(hero.sheet, spec.label, result);
    paintCrit(root);
    // The throw goes by itself, as the TV's does; the result stays in the head (playtest finding 1).
    const publicRoll = { campaign: campaign.id, who, title, result };
    void openThrow(
      root,
      { ...publicRoll, ...(note ? { note } : {}) },
      { hold: THROW_HOLD_MS },
    ).then(() => {
      showLast(kind ? `${title}: ${kind}` : title, result);
    });
    link.tellTable({
      v: 1,
      ...publicRoll,
      hero: hero.key,
      ...(askId ? { askId } : {}),
      ...(combat ? { combat: true } : {}),
    });
    return result;
  };
  const comfort = bindComfort({
    root,
    sheet: hero.sheet,
    max,
    kept: () => kept,
    save,
    throwRoll: (label, formula, combat) => throwRoll(parse(formula, label), combat),
    items: hero.items,
    rise: bindRise({ hero, stateKey: key, kept: () => kept, save }),
    askPause: () => askPause(campaign.id),
    gentle,
    paths: Boolean(campaign.growth?.heroes[hero.key]),
    hpClosed: (lost) => {
      tell.finishHurt(lost);
    },
    rename: (name) => {
      callHero(
        {
          campaign: campaign.id,
          hero: hero.key,
          bookName: written.name,
          stateKey: key,
          kept: () => kept,
          save,
        },
        name,
      );
    },
    hurt: (amount) => {
      focus.hurt(amount);
    },
  });
  const focus = bindFocus({
    root,
    sheet: hero.sheet,
    kept: () => kept,
    change: (next) => {
      save(next);
      comfort.refresh();
    },
    throwSave: (formula) => {
      const spec = cardRoll(
        { formula, label: 'Спасбросок: Телосложение', d20: '1', save: 'con' },
        hero.sheet,
        kept,
        null,
      );
      return typeof spec === 'string' ? spec : throwRoll(spec);
    },
  });
  const letSleep = keepAwake();
  // The conditions the DM's fight puts on this hero (offline Stage 1400): kept beside the player's
  // marks, drawn at once, the row flashes so the player sees it changed.
  const room = joinedRoom(campaign.id);
  const tell = bindTell({
    root,
    campaign: campaign.id,
    hero: hero.key,
    kept: () => kept,
    save,
    refresh: () => {
      comfort.refresh();
    },
    closeEdit: comfort.cancelHp,
    hurtConfirmed: link.tellSoon,
    hurt: (amount) => {
      save(takeDamage(kept, max, amount));
      paintHp();
      focus.hurt(amount);
    },
  });
  const stopJumps = bindJumps(root);
  const stopCards = room
    ? listenCards(
        room,
        campaign.id,
        hero.key,
        (heard) => {
          const before = JSON.stringify(kept.fromDm ?? null);
          const next = { conditions: heard.conditions, concentrating: heard.concentrating };
          // «Nothing ails you» to a sheet that heard nothing yet is no news.
          if (!kept.fromDm && !heard.conditions.length && !heard.concentrating) return;
          if (JSON.stringify(next) === before) return;
          save({ ...kept, fromDm: next });
          comfort.refresh();
          root.querySelector('.cond-row')?.classList.add('is-news');
        },
        keep.restore,
        (heard) => {
          growth.party(heard);
          tableHeard(
            {
              root,
              campaign: campaign.id,
              hero: hero.key,
              kept: () => kept,
              save,
              bookName: written.name,
              lowest: printed,
              level: at,
              levelKey,
              stateKey: key,
            },
            heard,
          );
        },
        withClassWord(campaign.id, hero, key, (word) => {
          if (word.kind === GROWTH_WORD) growth.heard(word.body);
          else if (word.kind === RISE_WORD)
            risesHeard({ hero, stateKey: key, kept: () => kept, save }, word.body);
          else if (word.kind === OWN_WORD) ownHeard(campaign.id, hero, word.body, key);
          else tell.heard(word);
        }),
      )
    : () => undefined;
  const paintHp = () => {
    comfort.paintHp();
    link.tellSoon();
  };
  const paintMode = () => {
    for (const b of root.querySelectorAll<HTMLElement>('[data-mode]')) {
      b.setAttribute('aria-pressed', String(b.dataset['mode'] === mode));
    }
  };
  root.addEventListener('click', (event) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-p]');
    if (!target) return;
    const what = target.dataset['p'] ?? '';
    const before = kept;
    if (comfort.press(what, target)) {
      if (kept.hp !== before.hp || kept.saves !== before.saves) link.tellSoon();
      return;
    }
    if (what === 'roll') {
      const { label = '', formula = '' } = target.dataset;
      const thrown = {
        ...Object.fromEntries(Object.entries(target.dataset)),
        formula: damageNow(label, formula),
      };
      const result = cardRoll(thrown, hero.sheet, kept, mode);
      const notice = must<HTMLElement>(root, '.save-result');
      if (typeof result === 'string') {
        const id = target.dataset['askId'];
        if (id && target.dataset['save'] && sendsToTv(campaign.id)) {
          noDice(campaign.id, hero.key, id, 'autoFailed');
          link.tellSoon();
        }
        notice.hidden = false;
        notice.textContent = result;
        bring(notice, 'nearest');
        return;
      }
      notice.hidden = true;
      throwRoll(result, target.hasAttribute('data-combat'), target.dataset['askId']);
      mode = null;
      paintMode();
    } else if (what === 'mode') {
      const wanted = target.dataset['mode'] as 'advantage' | 'disadvantage';
      mode = mode === wanted ? null : wanted;
      paintMode();
    } else if (what === 'death') {
      // A Champion of the 18th level (Survivor): with advantage, and 18 or more counts as 20.
      const tough = survivor(hero.sheet);
      const result = throwRoll({
        label: 'Спасбросок: От смерти',
        dice: [{ sides: 20, count: 1 }],
        modifier: 0,
        ...(tough ? { mode: 'advantage' as const } : {}),
      });
      const face = keptD20(result) ?? 1;
      const d20 = tough && face >= 18 ? 20 : face;
      const after = deathSave(kept.saves ?? NO_SAVES, d20);
      save(
        after.state === 'up'
          ? { ...kept, hp: 1, saves: NO_SAVES }
          : { ...kept, saves: after.saves },
      );
      paintHp();
    } else if (what === 'death-up') {
      save({ ...kept, hp: 1, saves: NO_SAVES });
      paintHp();
    } else if (what === 'death-hurt') {
      save(takeDamage({ ...kept, temp: 0 }, max, 1));
      paintHp();
    } else if (what === 'slot') {
      const level = Number(target.dataset['level'] ?? 0);
      const i = Number(target.dataset['i'] ?? 0);
      const dark = (kept.slots[level] ?? 0) > i;
      save(turnSlot(kept, level + 1, dark, hero.sheet.spellSlots.max[level] ?? 0));
      for (const slot of root.querySelectorAll<HTMLElement>(
        `.slot[data-level="${String(level)}"]`,
      )) {
        slot.classList.toggle('is-spent', Number(slot.dataset['i']) < (kept.slots[level] ?? 0));
        slot.setAttribute('aria-pressed', String(slot.classList.contains('is-spent')));
      }
      paintCast(root, hero.sheet, kept);
    } else if (what === 'level') {
      store.set(levelKey, at + Number(target.dataset['delta'] ?? 0));
      keep.touch();
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else if (what === 'totv') {
      const on = !sendsToTv(campaign.id);
      setSendsToTv(campaign.id, on);
      target.setAttribute('aria-pressed', String(on));
      target.title = on ? 'Броски видны на телевизоре' : 'Броски только на этом телефоне';
      link.paintLink();
    } else if (what === 'sound') {
      setSound(!soundOn());
      target.setAttribute('aria-pressed', String(soundOn()));
      target.innerHTML = `${icon(soundOn() ? 'sound' : 'mute').text}<span>Звук</span>`;
    }
  });
  // The player's own words: kept as they are written, sent to the book when the pen rests.
  root.addEventListener('input', (event) => {
    const field = event.target;
    if (!(field instanceof HTMLTextAreaElement)) return;
    const what = 'notes' in field.dataset ? 'notes' : 'about' in field.dataset ? 'about' : null;
    if (!what) return;
    save({ ...kept, [what]: field.value.trim() ? field.value : '' });
  });
  comfort.paintHp();
  link.tellStatus();
  return () => {
    link.stop();
    comfort.close();
    focus.stop();
    keep.stop();
    growth.stop();
    stopCards();
    tell.stop();
    stopJumps();
    letSleep();
    closeThrow();
  };
}
