(() => {
  const { el, esc, icon, panel, read, write, tell, signed } = window.AtTable;
  const heroes = window.LighthouseHeroes,
    rolls = window.TableRolls;
  const stored = read('hero');
  let id = Object.hasOwn(heroes, stored) ? stored : 'asya',
    displayActive = false;
  let firstVisit = !Object.hasOwn(heroes, stored);
  const link = window.RollLink;
  const relay = link.relay((packet) => tv.send('tv', packet));
  const linked = () => window.TableWindows.linked;
  function audience() {
    const available = !linked() || displayActive;
    const why = linked()
      ? available
        ? 'Общий бросок отправится на ТВ мастера.'
        : 'ТВ мастера отключён. Пока доступен только личный бросок.'
      : 'Общий бросок откроет отдельное окно на этом устройстве.';
    return { publicAvailable: available, why };
  }
  function display(active) {
    displayActive = active;
    if (!active) link.disconnected();
    const form = el('roll-form');
    if (!form) return;
    const { publicAvailable, why } = audience();
    const table = form.querySelector('[value="table"]');
    table.disabled = !publicAvailable;
    if (!publicAvailable) form.elements.audience.value = 'self';
    form.querySelector('.form-note').textContent = why;
  }
  const master = window.TableWindows.join(
    'player',
    (p) => {
      if (window.TableData.status(p)) display(p.active);
      if (p?.type === 'roll-status') link.receive(p);
      if (p?.type === 'display-closed') {
        display(false);
        tell('Телевизор уже закрыт. Бросок остался на листе.');
      }
    },
    () => display(false),
  );
  const tv = window.TableWindows.host(['tv'], {
    opening: relay.clear,
    closed: relay.clear,
    ready() {
      tv.send('tv', { type: 'frame', frame: { kind: 'idle' } });
      relay.ready();
    },
    message(role, p) {
      if (role === 'tv') relay.acknowledge(p);
    },
  });
  function publish(packet) {
    if (linked()) {
      if (displayActive && master.send(packet)) return 'Через мастера';
      display(false);
      tell('Связь с мастером прервалась. Выберите личный бросок.');
      return false;
    }
    if (!tv.open('tv')) return false;
    if (relay.queue(packet)) return 'Отдельное окно';
    tell('Очередь на ТВ заполнена. Повторите после показа.');
    return false;
  }
  function dice(prepared = {}) {
    rolls.composer({
      actor: id,
      hero: prepared.sides ? undefined : heroes[id],
      ...prepared,
      publish,
      ...audience(),
    });
  }
  const weaponNames = {
    longsword: 'Длинный меч',
    handaxe: 'Ручной топор',
    rapier: 'Рапира',
    shortbow: 'Короткий лук',
    quarterstaff: 'Боевой посох',
  };
  function sheetRolls(h) {
    const skills = Object.entries(h.skills)
      .map(
        ([key, modifier]) =>
          `<button type="button" data-skill="${key}" aria-description="Личный бросок d20">${icon('dice')}${rolls.skills[key]} ${signed(modifier)}</button>`,
      )
      .join('');
    const weapons = h.weapons
      .map(
        ({ weaponId, damage }) =>
          `<button type="button" data-weapon="${weaponId}">${weaponNames[weaponId]} · урон ${damage.count}d${damage.sides} ${signed(damage.bonus)}${icon('arrow')}</button>`,
      )
      .join('');
    return `<details><summary>Навыки</summary><p class="sheet-hint">Лично · Нажмите навык, чтобы сразу бросить d20. Для показа выберите навык в «Кубиках».</p><div class="sheet-rolls">${skills}</div></details>
      <details><summary>Оружие</summary><p class="sheet-hint">Откроется настройка броска.</p><div class="sheet-rolls">${weapons}</div></details>`;
  }
  function backupSpec() {
    const { valid, fields, entry } = window.TableBackup;
    const keys = Object.keys(heroes);
    return window.TableVault.configure(
      {
        role: 'player',
        explain:
          'Выбранный герой и здоровье всей тройки сохраняются в профиле браузера. Версия 3 также содержит вещи и личные записи всех трёх героев. Версия 4 включает казну этой партии. Версия 6 хранит личные пути и уговоры. Более ранние копии очищают пути и уговоры. Старые версии сбрасывают казну, версия 1 очистит рюкзаки и записи. Файл храните у себя. Временные изменения пропадают при перезагрузке окна.',
        blocked: () =>
          window.HeroPaths.drafts.size
            ? 'Сохраните или сбросьте черновики личных историй.'
            : window.Satchel.pending().length
              ? 'Сохраните личные заметки или верните прежний текст.'
              : window.SheetHealth.dirty()
                ? 'Сначала повторите сохранение здоровья на листе каждого героя.'
                : '',
        snapshot: () => ({
          selected: id,
          party: keys.map((hero) => ({ hero, hp: window.SheetHealth.value(hero) })),
        }),
        updates(data) {
          valid(
            fields(data, ['selected', 'party']) &&
              keys.includes(data.selected) &&
              Array.isArray(data.party),
          );
          valid(
            data.party.length === keys.length &&
              data.party.every((v) => window.TableData.hero(v, heroes)) &&
              new Set(data.party.map((v) => v.hero)).size === keys.length,
          );
          return [
            entry('hero', data.selected),
            ...data.party.map((v) => entry('hp-' + v.hero, v.hp)),
          ];
        },
        describe: (data) =>
          heroes[data.selected].name +
          ' · ' +
          data.party
            .map((v) => heroes[v.hero].name.split(' ')[0] + ' ' + v.hp + '/' + heroes[v.hero].hp)
            .join(' · '),
      },
      [...window.Satchel.extensions, window.HeroPaths.extension],
    );
  }
  const spec = backupSpec();
  function backup(back = choose) {
    window.TableBackup.open({
      ...spec,
      back,
      connected: () => tv.active('tv'),
      pending: [...window.Satchel.pending(), ...window.HeroPaths.pending()],
    });
  }
  function choose() {
    const d = panel(
      'Выберите героя',
      `<p class="panel-intro">Три листа на этом устройстве · Уровень 3. Выберите своего героя.</p><div class="hero-options">${Object.entries(
        heroes,
      )
        .map(
          ([key, h]) =>
            `<button data-hero="${key}" ${key === id ? 'aria-current="true"' : ''}><img src="art/portrait-${key}.webp" alt=""><span><strong>${esc(h.name)}</strong><small>${esc(h.role)} · ${esc(h.subtitle.split(' · ')[0])}</small></span>${icon(key === id ? 'check' : 'chevron')}</button>`,
        )
        .join(
          '',
        )}</div><button class="subtle" data-backup>${icon('shelf')} Сохранения · Резервная копия</button>`,
    );
    d.querySelector('[data-backup]').onclick = () => backup();
    d.querySelectorAll('[data-hero]').forEach(
      (b) =>
        (b.onclick = () => {
          d.close();
          selectHero(b.dataset.hero);
        }),
    );
  }
  function selectHero(key) {
    firstVisit = false;
    id = key;
    write('hero', id);
    render();
    el('hero-card').querySelector('.vitals').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function render() {
    const h = heroes[id];
    const card = el('hero-card');
    card.innerHTML = `<div class="hero-art"><img src="art/portrait-${id}.webp" alt="Портрет ${esc(h.name)}"><div class="hero-art-foot">${firstVisit ? '<button data-first-hero>Выбрать героя · Ася, Тэс или Финн</button>' : '<span class="small-star">✦</span><span>Экипаж «Чайника»</span>'}</div></div>
      <div class="hero-paper"><div class="running"><span>Путевой лист</span><span class="running-line"></span><span>Уровень 3</span></div>
      <h1>${esc(h.name)}</h1><p class="hero-byline">${esc(h.role)} · ${esc(h.subtitle.split(' · ')[0])}</p><p class="hero-role">${esc(h.description)}</p>
      <div class="vitals" tabindex="-1" aria-label="Здоровье, защита и скорость"><div class="hp-stat"><span class="fine">Здоровье</span><div><button aria-label="Уменьшить здоровье" data-hp="-1">−</button><button data-adjust-hp aria-haspopup="dialog" title="Урон и лечение"><strong id="hero-hp"></strong></button><button aria-label="Восстановить здоровье" data-hp="1">+</button></div></div><div><span class="fine">Защита</span><strong>${h.ac}</strong></div><div><span class="fine">Скорость</span><strong>${h.speed} <small>фт</small></strong></div></div>
      <div class="sheet-correction" data-correction hidden>
        <span role="status"></span><button type="button" data-undo-hp>Отменить</button>
      </div>
      <div class="sheet-alert" data-zero role="status" hidden>0 здоровья · Состояние и доступные действия определяет мастер. Проверки выполняйте по его просьбе. Свободный бросок доступен в «Кубиках».</div>
      <div class="sheet-alert" data-temporary role="alert" hidden><span></span> <button class="paper-action" data-retry>Повторить сохранение</button> <button class="paper-action" data-open-pending hidden></button></div>
      <div class="ability-heading"><h2>Характеристики</h2><span>${icon('dice')}Проверка d20</span></div>
      <div class="abilities">${h.abilities.map((a) => `<button data-ability="${a.key}" aria-label="${rolls.abilities[a.key]}, бросить d20 ${signed(a.modifier)}"><span>${rolls.abilities[a.key]}</span><b>${a.score}</b><small>${signed(a.modifier)}</small></button>`).join('')}</div>
      <div class="path-tools"><button class="kit-opener" data-my-path="${id}">${icon('compass')}<span>Мой путь</span>${icon('chevron')}</button>
      <button class="kit-opener" data-kit>${icon('shelf')} Рюкзак и заметки ${icon('chevron')}</button></div>
      <div class="player-lore">${sheetRolls(h)}<details open><summary>О герое</summary><p>${esc(h.motive)}</p><p><b>При себе.</b> ${esc(h.keepsake)}.</p></details><details><summary>Что я могу сделать</summary><ul>${h.cues.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></details></div>
      <button class="kit-opener" data-tutorial>${icon('dice')} Пробная партия · 6 шагов</button>
      <nav class="sheet-links"  aria-label="Действия с листом">
        <button class="plate-button" data-vitals>К здоровью</button>
        <button class="plate-button" data-sheet-dice>${icon('dice')}К броску</button>
        <button class="plate-button" data-copies>${icon('shelf')}Сохранения</button>
      </nav></div>`;
    card.querySelector('[data-my-path]').onclick = () => window.PathView.open(id);
    window.PathView.refresh();
    card.querySelector('[data-kit]').onclick = () => window.Satchel.open(id);
    card.querySelector('[data-tutorial]').onclick = () =>
      window.TableRehearsal.open(false, () => el('panel').close());
    const prompt = card.querySelector('[data-first-hero]');
    if (prompt) prompt.onclick = choose;
    card.querySelector('[data-vitals]').onclick = () => {
      const vitals = card.querySelector('.vitals');
      vitals.focus({ preventScroll: true });
      vitals.scrollIntoView({ block: 'center' });
    };
    card.querySelector('[data-sheet-dice]').onclick = () => dice();
    card.querySelector('[data-copies]').onclick = () => backup(() => el('panel').close());
    window.SheetHealth.bind(id, selectHero);
    card.querySelectorAll('[data-skill]').forEach((b) => {
      const key = b.dataset.skill;
      b.onclick = () => void rolls.play(rolls.create(id, 20, 1, h.skills[key], key));
    });
    card.querySelectorAll('[data-weapon]').forEach((b) => {
      const { sides, count, bonus } = h.weapons.find((w) => w.weaponId === b.dataset.weapon).damage;
      b.onclick = () => dice({ sides, count, modifier: bonus });
    });
    card.querySelectorAll('[data-ability]').forEach(
      (b) =>
        (b.onclick = () => {
          const a = h.abilities.find((v) => v.key === b.dataset.ability);
          void rolls.play(rolls.create(id, 20, 1, a.modifier, a.key));
        }),
    );
  }
  window.addEventListener('storage', window.PathView.refresh);
  window.addEventListener('focus', window.PathView.refresh);
  el('choose-hero').onclick = choose;
  el('dice-open').onclick = () => dice();
  render();
})();
