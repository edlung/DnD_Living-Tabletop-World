import { dieFace, skillArt } from '../art.ts';
import { dress, type Campaign, type Hero } from '../data.ts';
import { setSound, soundOn } from '../sound.ts';
import { h, icon, must, paragraphs, raw, store, type Html } from '../html.ts';
import { parse, roll, type RollSpec, type Sides } from '../roll.ts';
import {
  abilityMod,
  initiative,
  level,
  passivePerception,
  proficiency,
  saveBonus,
  skillBonus,
  weaponRoll,
} from '../sheet.ts';
import { ABILITIES, ABILITY, CLASSES, SKILLS, WEAPONS, signed } from '../words.ts';
import { closeThrow, openThrow } from './throw.ts';
import { atLevel, MAX_LEVEL } from '../levels.ts';
import type { RemoteRoll } from '../remote/message.ts';
import { listenCards, sendRoll, sendStatus } from '../remote/relay.ts';
import { deathSave } from '../fight/rules.ts';
import { downMarkup, NO_SAVES, settled } from './death.ts';
import { joinedRoom, sendsToTv, setSendsToTv } from '../remote/room.ts';
import { featuresPanel, hpNote, inspirationChip, restPanel } from './card-parts.ts';
import { bindComfort } from './card-comfort.ts';
import { conditionRow, itemsPanel, pursePanel } from './card-belongings.ts';
import { speedOf } from './ailments.ts';
import { cardRoll } from './card-roll.ts';
import { keepAwake } from '../awake.ts';
import { takeDamage, type Kept } from './hero-state.ts';
import { bindKeep } from './card-keep.ts';
import { thisDevice } from './device.ts';
import { spellsPanel } from './card-spells.ts';
import { helpChip } from './card-help.ts';
import { levelLed, tableHeard, withClassWord } from './card-table.ts';
import { bindJumps, jumpsNav } from './card-jumps.ts';
import { bindTell } from './card-tell.ts';
import { givenName } from '../hero-names.ts';
import { critNote, keptD20, classLine, survivor } from './subclass.ts';
import { caption, lastRoll, THROW_HOLD_MS } from './card-last.ts';
import { askPause } from './card-pause.ts';

/**
 * The player's screen (docs/OFFLINE_TABLE_PLAN.md §5): the hero's card in the campaign's style on
 * the player's own phone. Everything rolls with a press — the background dims and the obsidian
 * dice fall across the card. Hit points and spent spell slots stay on this phone; at 0 hit points
 * the card keeps death saving throws, and the hero's status goes to the table's book (ADR 0078).
 * Offline Stage 1350 added hit points by a number with temporary ones, the class features with
 * their uses, both rests with Hit Point Dice, Heroic Inspiration and the table's link in words.
 */

const SIDES: readonly Sides[] = [4, 6, 8, 10, 12, 20, 100];

/** «Пауза» (offline Stage 1360): a call to the book without a name, only when the phone joined a room. */
function pauseButton(campaign: Campaign): Html {
  if (!joinedRoom(campaign.id)) return raw('');
  return h`<button type="button" class="tool is-named ask-pause" data-p="sheet" data-sheet="pause" aria-label="Попросить паузу" title="Попросить паузу">${icon('pause')}<span>Пауза</span></button>`;
}

/** «На ТВ» on the card (ADR 0077): only when the phone joined a table's room. */
function tvToggle(campaign: Campaign): Html {
  if (!joinedRoom(campaign.id)) return raw('');
  const on = sendsToTv(campaign.id);
  return h`<button type="button" class="tool to-tv" data-p="totv" aria-pressed="${String(on)}" title="${on ? 'Броски видны на телевизоре' : 'Броски только на этом телефоне'}">${icon('tv')}<span>На ТВ</span><i class="link-dot" aria-hidden="true"></i></button>`;
}

function cardMarkup(campaign: Campaign, hero: Hero, kept: Kept, lowest: number): Html {
  const s = hero.sheet;
  // The DM's book leads the level once this phone has heard it (offline Stage 1490).
  const led = Boolean(joinedRoom(campaign.id)) && levelLed(campaign.id);
  const classes = classLine(s);
  const skills = Object.entries(SKILLS).sort((a, b) => a[1].name.localeCompare(b[1].name, 'ru'));
  return h`<div class="player-scroll">
    <div class="player-head"><header class="player-top">
      <button type="button" class="dm-home" data-p="sheet" data-sheet="leave" data-arg="#player-${campaign.id}" aria-label="Другой герой" title="Другой герой">${icon('left')}</button>
      <span class="player-campaign">${campaign.title}</span>
      <span class="player-tools">${tvToggle(campaign)}${pauseButton(campaign)}<button type="button" class="tool is-named" data-p="sound" aria-label="Звук кубиков" aria-pressed="${String(soundOn())}">${icon(soundOn() ? 'sound' : 'mute')}<span>Звук</span></button></span>
    </header>${jumpsNav()}
    <p class="turn-line" role="status" aria-live="polite" hidden></p>
    <p class="last-roll" hidden></p></div>
    <p class="tv-heard" role="status" aria-live="polite"></p>
    <div class="keep-note" role="status" hidden></div>
    <div class="sheet"><div class="sheet-side">
    <section class="hero-plate">
      ${hero.img ? h`<img class="hero-art" src="${hero.img.src}" alt="" />` : ''}
      <div class="hero-name-plate"><span class="eyebrow">${classes}</span><h1>${hero.name}</h1></div>
    </section>
    <div class="player-level" role="group" aria-label="Уровень героя">
      <span>Уровень</span>
      ${
        led
          ? h`<b>${level(s)}</b><small class="level-led">ведёт мастер</small>`
          : h`<button type="button" data-p="level" data-delta="-1" aria-label="Уровень ниже" ${level(s) <= lowest ? 'disabled' : ''}>${icon('minus')}</button>
      <b>${level(s)}</b>
      <button type="button" data-p="level" data-delta="1" aria-label="Уровень выше" ${level(s) >= MAX_LEVEL ? 'disabled' : ''}>${icon('plus')}</button>`
      }
      ${inspirationChip(kept)}${helpChip()}
    </div>
    <section class="vitals">
      <div class="vital shield"><b>${s.armorClass}</b><span>КД</span></div>
      <div class="vital hp" aria-label="Хиты">
        <button type="button" data-p="hp" data-delta="-1" aria-label="Минус хит">${icon('minus')}</button>
        <button type="button" class="hp-open" data-p="sheet" data-sheet="hp" aria-label="Хиты: ввести урон, лечение или временные"><b class="hp-now">${kept.hp}</b><span class="hp-note">${hpNote(kept, s.hitPoints.max)}</span><span>Хиты</span></button>
        <button type="button" data-p="hp" data-delta="1" aria-label="Плюс хит">${icon('plus')}</button>
      </div>
      <div class="vital"><b class="speed-now">${speedOf(kept, s.speedFt)}</b><span>футов</span></div>
      <button type="button" class="vital is-roll" data-p="roll" data-formula="1к20${signed(initiative(s)).replace('−', '-')}" data-label="Инициатива" data-d20="1" data-check="1"><b>${signed(initiative(s))}</b><span>Инициатива</span></button>
    </section>
    ${conditionRow(kept)}
    <div class="death-slot">${kept.hp === 0 ? downMarkup(kept.saves ?? NO_SAVES, campaign.noDeathSaves === true) : ''}</div>
    </div><div class="sheet-main">
    <section class="panel attacks" data-part="attacks"><h2>Атаки</h2><p class="attacks-down" role="note">Хиты на нуле: герой без сознания и не атакует.</p>${(s.attacksPerAction ?? 1) > 1 ? h`<p class="muted attacks-note">Атак за одно действие «Атака»: ${s.attacksPerAction ?? 1}</p>` : ''}<div class="weapons">${hero.weapons.map(
      (w) => {
        const r = weaponRoll(s, w.id);
        const weapon = WEAPONS[w.id];
        if (!r || !weapon) return raw('');
        return h`<article class="weapon">${w.art ? h`<img src="${w.art.src}" alt="" />` : ''}<div><h3>${weapon.name}</h3><p>${weapon.ranged ? 'дальнобойное' : 'рукопашное'} · ${weapon.type}</p></div>
        <button type="button" class="roll-pill" data-p="roll" data-formula="1к20${signed(r.attack).replace('−', '-')}" data-label="${weapon.name}: атака" data-d20="1">Атака ${signed(r.attack)}</button>
        <button type="button" class="roll-pill is-damage" data-p="roll" data-formula="${r.damage.replace('−', '-')}" data-label="${weapon.name}: урон">Урон ${r.damage}</button></article>`;
      },
    )}</div></section>
    ${featuresPanel(s, kept)}
    ${spellsPanel(hero, kept)}
    <section class="panel checks" aria-label="Характеристики и спасброски"><h2>Характеристики</h2><div class="abilities">${ABILITIES.map(
      (a) => {
        const m = abilityMod(s, a);
        const save = saveBonus(s, a);
        const art = skillArt(campaign.ui, a);
        return h`<div class="ability">
        <button type="button" class="ability-check" data-p="roll" data-formula="1к20${signed(m).replace('−', '-')}" data-label="Проверка: ${ABILITY[a].name}" data-d20="1" data-check="1">
          ${art ? h`<img class="ability-icon" src="${art}" alt="" />` : ''}<span class="ability-name">${ABILITY[a].name}</span><b>${signed(m)}</b><small>${s.abilities[a]}</small></button>
        <button type="button" class="ability-save ${s.savingThrows.includes(a) ? 'is-proficient' : ''}" data-p="roll" data-formula="1к20${signed(save).replace('−', '-')}" data-label="Спасбросок: ${ABILITY[a].name}" data-d20="1" data-save="${a}">спас ${signed(save)}</button>
      </div>`;
      },
    )}</div>
    <p class="player-note save-result" role="status" hidden></p>
    <p class="player-note">Бонус мастерства ${signed(proficiency(s))} · Пассивная внимательность ${passivePerception(s)}</p></section>
    <section class="panel skills-panel"><h2>Навыки</h2><ul class="skills">${skills.map(
      ([id, skill]) => {
        const bonus = skillBonus(s, id);
        const mark = s.skills.expertise.includes(id)
          ? 'is-expert'
          : s.skills.proficient.includes(id)
            ? 'is-proficient'
            : '';
        const art = skillArt(campaign.ui, id);
        const status = mark === 'is-expert' ? 'экспертиза' : mark ? 'владение' : '';
        return h`<li><button type="button" class="${mark}" data-p="roll" data-formula="1к20${signed(bonus).replace('−', '-')}" data-label="${skill.name}" data-d20="1" data-check="1" aria-label="${skill.name} ${signed(bonus)}${status ? `, ${status}` : ''}">
        ${art ? h`<img src="${art}" alt="" />` : h`<i></i>`}<span class="skill-name">${skill.name}<small>${ABILITY[skill.ability].short}${status ? h`<span class="skill-status"> · ${status}</span>` : ''}</small></span><b>${signed(bonus)}</b></button></li>`;
      },
    )}</ul></section>
    ${restPanel(s, kept)}
    ${pursePanel(kept)}
    ${itemsPanel(hero.items, kept)}
    <div class="from-dm-slot"></div>
    <section class="panel story"><h2>Кто ты</h2>${paragraphs(hero.description)}</section>
    <p class="keep-line" role="status"></p>
  </div></div>
  </div>
  <nav class="player-dice" aria-label="Кубики">
    <div class="player-mode" role="group" aria-label="Преимущество или помеха">
      <button type="button" data-p="mode" data-mode="advantage" aria-pressed="false">Преим.</button>
      <button type="button" data-p="mode" data-mode="disadvantage" aria-pressed="false">Помеха</button>
    </div>
    <div class="player-free">${SIDES.map((d) => h`<button type="button" class="die-button" data-p="roll" data-formula="1к${d}" data-label="к${d}" ${d === 20 ? raw('data-d20="1"') : ''}>${dieFace(campaign.ui, d)}</button>`)}</div>
  </nav>
  <div class="sheet-slot"></div>`;
}

export function mountPlayer(
  host: HTMLElement,
  campaign: Campaign,
  written: Hero,
  from = 0,
): () => void {
  // The hero's level: the code's or the table's, or what the player set on this phone, never below
  // the campaign's own (offline Stage 1310).
  const lowest = Math.max(level(written.sheet), Math.min(MAX_LEVEL, from));
  const levelKey = `herolevel:${campaign.id}:${written.key}`;
  const at = Math.min(MAX_LEVEL, Math.max(lowest, store.get<number>(levelKey, lowest)));
  // The name the table gave the hero, from its QR code or the DM's book (offline Stage 1490).
  const hero: Hero = {
    ...written,
    name: givenName(campaign.id, written.key) ?? written.name,
    sheet: atLevel(written.sheet, at),
  };
  const max = hero.sheet.hitPoints.max;
  const gentle = campaign.noDeathSaves === true;
  const key = `hero:${campaign.id}:${hero.key}`;
  const untouched: Kept = { hp: max, slots: [], max };
  const had = store.get<Kept | null>(key, null);
  const found = had ?? untouched;
  let kept: Kept =
    found.max === undefined || found.max === max
      ? { ...found, max }
      : { ...found, hp: Math.max(0, Math.min(max, found.hp + max - found.max)), max };
  store.set(key, kept);
  let mode: 'advantage' | 'disadvantage' | null = null;
  host.innerHTML = h`<div class="player">${cardMarkup(campaign, hero, kept, lowest)}</div>`.text;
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
  });
  const save = (next: Kept) => {
    kept = settled(next, gentle);
    store.set(key, kept);
    keep.changed();
  };
  // The hero's hit points and death saves to the table's book (ADR 0078): a moment after the last
  // change (ten presses of «−1» are one message: the whole table shares one address and the relay
  // counts posts by it) and every 30 seconds while the card is open, so a book opened later hears
  // them too.
  let pending = 0;
  const tellSoon = () => {
    window.clearTimeout(pending);
    pending = window.setTimeout(tellStatus, 700);
  };
  // The table's link (offline Stage 1350): each answer of the relay, a roll's or a status's, says
  // whether this phone reaches the table's book; the line under the header keeps saying it while it
  // does not, and the dot on «На ТВ» shows it at a glance. Without a link it checks again sooner.
  const heard = must<HTMLElement>(root, '.tv-heard');
  let link: 'ok' | 'closed' | 'down' | null = null;
  let retry = 0;
  // Answers can come back out of order (a slow one after a later one): only the answer to the
  // newest question says the state.
  let asked = 0;
  let newest = 0;
  const ask = () => (asked += 1);
  const paintLink = () => {
    if (!joinedRoom(campaign.id)) return;
    root.dataset['link'] = link ?? '';
    heard.textContent =
      link === 'down'
        ? 'Нет связи со столом: называйте результаты вслух'
        : link === 'closed'
          ? 'Книга мастера сейчас закрыта: называйте результаты вслух'
          : sendsToTv(campaign.id)
            ? ''
            : 'Броски только на этом телефоне';
    heard.dataset['state'] = link === 'ok' ? 'heard' : 'missed';
  };
  const answered = (n: number, count: number | null) => {
    if (n < newest) return;
    newest = n;
    link = count === null ? 'down' : count === 0 ? 'closed' : 'ok';
    paintLink();
    if (link === 'ok') keep.linked();
    window.clearTimeout(retry);
    if (link !== 'ok') retry = window.setTimeout(tellStatus, 10_000);
  };
  const tellStatus = () => {
    const room = joinedRoom(campaign.id);
    if (!room || document.visibilityState === 'hidden') return;
    const n = ask();
    void sendStatus(room, {
      v: 1,
      campaign: campaign.id,
      hero: hero.key,
      hp: kept.hp,
      max,
      saves: kept.saves ?? NO_SAVES,
      device: thisDevice(),
    }).then((count) => {
      answered(n, count);
    });
  };
  const beat = window.setInterval(tellStatus, 30_000);
  const onVisible = () => {
    tellStatus();
  };
  const onOffline = () => {
    answered(ask(), null);
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onVisible);
  window.addEventListener('offline', onOffline);
  // A roll for the TV goes to the table's room; the line under the header says what became of it.
  const tellTable = (message: RemoteRoll) => {
    const room = joinedRoom(campaign.id);
    if (!room || !sendsToTv(campaign.id)) return;
    const n = ask();
    void sendRoll(room, message).then((count) => {
      answered(n, count);
    });
  };
  const showLast = lastRoll(root);
  const throwRoll = (spec: RollSpec) => {
    const { title, kind } = caption(spec.label);
    const who = kind ? `${hero.name} · ${kind}` : hero.name;
    const result = roll(spec);
    const note = critNote(hero.sheet, spec.label, result);
    // The throw goes by itself, as the TV's does; the result stays in the head (playtest finding 1).
    const request = { campaign: campaign.id, who, title, result, ...(note ? { note } : {}) };
    void openThrow(root, request, { hold: THROW_HOLD_MS }).then(() => {
      showLast(kind ? `${title}: ${kind}` : title, result);
    });
    tellTable({ v: 1, campaign: campaign.id, who, title, result });
    return result;
  };
  const comfort = bindComfort({
    root,
    sheet: hero.sheet,
    max,
    kept: () => kept,
    save,
    throwRoll: (label, formula) => throwRoll(parse(formula, label)),
    items: hero.items,
    askPause: () => askPause(campaign.id),
    gentle,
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
    hurt: (amount) => {
      save(takeDamage(kept, max, amount));
      paintHp();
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
          if (JSON.stringify(next) === before) return;
          save({ ...kept, fromDm: next });
          comfort.refresh();
          root.querySelector('.cond-row')?.classList.add('is-news');
        },
        keep.restore,
        (heard) => {
          tableHeard(
            {
              root,
              campaign: campaign.id,
              hero: hero.key,
              bookName: written.name,
              lowest,
              level: at,
              levelKey,
              stateKey: key,
            },
            heard,
          );
        },
        withClassWord(campaign.id, hero, key, tell.heard),
      )
    : () => undefined;
  const paintHp = () => {
    comfort.paintHp();
    tellSoon();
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
      if (kept.hp !== before.hp || kept.saves !== before.saves) tellSoon();
      return;
    }
    if (what === 'roll') {
      const result = cardRoll(target.dataset, hero.sheet, kept, mode);
      const notice = must<HTMLElement>(root, '.save-result');
      if (typeof result === 'string') {
        notice.hidden = false;
        notice.textContent = result;
        notice.scrollIntoView({ block: 'nearest' });
        return;
      }
      notice.hidden = true;
      throwRoll(result);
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
      const slots = [...kept.slots];
      slots[level] = (slots[level] ?? 0) > i ? i : i + 1;
      save({ ...kept, slots });
      for (const slot of root.querySelectorAll<HTMLElement>(
        `.slot[data-level="${String(level)}"]`,
      )) {
        slot.classList.toggle('is-spent', Number(slot.dataset['i']) < (slots[level] ?? 0));
      }
    } else if (what === 'level') {
      store.set(levelKey, at + Number(target.dataset['delta'] ?? 0));
      keep.touch();
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else if (what === 'totv') {
      const on = !sendsToTv(campaign.id);
      setSendsToTv(campaign.id, on);
      target.setAttribute('aria-pressed', String(on));
      target.title = on ? 'Броски видны на телевизоре' : 'Броски только на этом телефоне';
      paintLink();
    } else if (what === 'sound') {
      setSound(!soundOn());
      target.setAttribute('aria-pressed', String(soundOn()));
      target.innerHTML = `${icon(soundOn() ? 'sound' : 'mute').text}<span>Звук</span>`;
    }
  });
  root.classList.toggle('is-down', kept.hp === 0);
  tellStatus();
  return () => {
    window.clearInterval(beat);
    window.clearTimeout(pending);
    window.clearTimeout(retry);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', onVisible);
    window.removeEventListener('offline', onOffline);
    comfort.close();
    keep.stop();
    stopCards();
    tell.stop();
    stopJumps();
    letSleep();
    closeThrow();
  };
}

export function mountPicker(host: HTMLElement, campaign: Campaign): () => void {
  host.innerHTML = h`<div class="picker">
    <header class="player-top"><a class="dm-home" href="#start" aria-label="К выбору книги">${icon('left')}</a><span class="player-campaign">${campaign.title}</span><span></span></header>
    <h1>Кто вы в этой истории?</h1>
    <p class="muted">Обычно мастер показывает QR-код героя из своей книги. Здесь можно выбрать самому.</p>
    <div class="picker-grid">${campaign.heroes.map(
      (hero) => h`<a class="picker-hero" href="#player-${campaign.id}-${hero.key}">
        ${hero.img ? h`<img src="${hero.img.thumb ?? hero.img.src}" alt="" />` : ''}
        <span class="picker-name">${hero.name}</span>
        <span class="picker-class">${hero.sheet.classes.map((c) => CLASSES[c.classId] ?? c.classId).join(', ')}</span></a>`,
    )}</div>
  </div>`.text;
  dress(must<HTMLElement>(host, '.picker'), campaign);
  return () => undefined;
}
