(() => {
  const { el, esc, icon, panel, read, write, tell, signed } = window.AtTable;
  const heroes = window.LighthouseHeroes,
    rolls = window.TableRolls;
  const lan = window.TableLAN;
  const stats = window.GrowthStats,
    growth = window.SheetGrowth;
  let shownLevel;
  const stored = read('hero');
  let id = Object.hasOwn(heroes, stored) ? stored : 'asya',
    displayActive = false;
  let firstVisit = !Object.hasOwn(heroes, stored);
  const link = window.RollLink;
  const relay = link.relay((packet) => tv.send('tv', packet));
  const linked = () => window.TableWindows.linked;
  const slots = window.TableSlots;
  let connection = linked() ? 'waiting' : 'solo';
  const states = {
    waiting: 'Подключение',
    online: 'С мастером',
    lost: 'Связь потеряна',
    solo: 'Отдельно',
  };
  function updateLink(next) {
    connection = next;
    window.ChartSheet.connection(next);
    window.NotebookSheet.connection(next);
    const status = el('sheet-connection');
    status.textContent = '№' + (slots.id + 1) + ' · ' + states[next];
    status.dataset.link = next;
    const row = document.querySelector('[data-sheet-party]');
    if (row) {
      row.querySelector('strong').textContent = slots.label() + ' · ' + states[next];
      row.querySelector('[data-switch]').hidden = linked();
      row.querySelector('[data-alone]').hidden = next !== 'lost' || (!!lan && !lan.ended());
      row.querySelector('[data-link-help]').textContent = {
        waiting: 'Ждём ответа книги мастера. Пока можно играть на листе.',
        online:
          'Номер задан книгой. Договоритесь о героях за столом. С книгой связаны улики, знакомые, обещания, открытая карта и броски для ТВ.',
        lost: 'Закройте лист и откройте его из книги снова или продолжите отдельно с теми же записями.',
        solo: 'Сверьте номер с мастером и назовите своего героя. Между устройствами нет синхронизации.',
      }[next];
    }
    const old = document.querySelector('[data-profiles] [data-detach]');
    if (old) old.hidden = next !== 'lost' || (!!lan && !lan.ended());
    const note = el('roll-form')?.querySelector('.form-note');
    if (note) note.textContent = audience().why;
  }
  function leave() {
    if (lan?.ended()) return lan.rejoin();
    if (!master.leave()) return tell('Проверьте связь с книгой и повторите.');
    tell('Лист работает отдельно. Номер партии остался прежним.');
  }
  function audience() {
    const available = !linked() || displayActive;
    const why = linked()
      ? available
        ? 'Показ на ТВ мастера.'
        : connection === 'lost'
          ? 'Связь с мастером прервалась. Доступен только личный бросок.'
          : 'ТВ мастера отключён. Пока доступен только личный бросок.'
      : 'Своё окно ТВ на этом устройстве.';
    return { publicAvailable: available, why: lan && linked() ? lan.why() : why };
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
      if (p?.type === 'notebooks') window.NotebookSheet.receive(p);
      if (window.SeaChart.valid(p)) window.ChartSheet.receive(p);
      if (window.TableData.status(p)) display(p.active);
      if (p?.type === 'roll-status') link.receive(p);
      if (p?.type === 'display-closed') {
        display(false);
        tell('Телевизор уже закрыт. Бросок остался на листе.');
      }
    },
    () => display(false),
    updateLink,
  );
  window.NotebookSheet.link(master);
  lan?.bind(() => (firstVisit ? null : id));
  const tv = window.TableWindows.host(['tv'], {
    changed: () => document.querySelector('[data-parties]')?.dispatchEvent(new Event('refresh')),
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
      hero: prepared.sides ? undefined : stats.current(id),
      ...prepared,
      publish,
      ...audience(),
    });
  }
  window.SheetWeapons.open = dice;
  function prepareButton(group) {
    return `<button type="button" class="plate-button" data-prepare-check="${group}" aria-pressed="false"
      aria-description="Обычно бросок видите только вы. Нажмите, чтобы выбрать показ перед следующим броском.">${icon('dice')}Настроить</button>`;
  }
  function sheetRolls(h) {
    const skills = Object.entries(h.skills)
      .sort(([a], [b]) => rolls.skills[a].localeCompare(rolls.skills[b], 'ru'))
      .map(
        ([key, modifier]) =>
          `<button type="button" data-skill="${key}" aria-description="Личный бросок d20">${icon('dice')}<span>${rolls.skills[key]}</span> <b>${signed(modifier)}</b></button>`,
      )
      .join('');
    const weapons = window.EffectView.sheet(h);
    return `<details id="skills"><summary>Навыки</summary>
      <div class="skill-actions"><p class="sheet-hint" aria-live="polite">d20 · сразу себе</p>${prepareButton('skill')}
      <button class="plate-button phone-only" data-open-weapons>${icon('swords')}К оружию</button></div>
      <div class="sheet-rolls">${skills}</div></details>
      <details id="weapons"><summary>Оружие</summary><gear-link mode="weapons"></gear-link><button class="strike-link" data-strike-local aria-haspopup="dialog">Атака по цели</button><p class="sheet-hint">Отдельные броски атаки и урона</p><div class="sheet-rolls">${weapons}</div></details>`;
  }
  const spec = window.SheetBackup(() => id, tv);
  function backup(back = choose, start = false) {
    (start ? window.TableStart.open : window.TableBackup.open)({
      occupied: (group) =>
        [
          'hero',
          'heroSheet',
          'purse',
          'sheetPowers',
          'sheetLife',
          'sheetGrowth',
          'sheetChart',
          'sheetContacts',
          'sheetClues',
          'sheetDecisions',
          'sheetMarket',
          'sheetCraft',
          'sheetGear',
          'sheetAdventure',
          ...Object.keys(heroes).flatMap((k) => ['hp-' + k, 'kit-' + k]),
        ].some((k) => localStorage.getItem(window.AtTable.storageKey(k, group)) !== null) ||
        [
          'heroSheet',
          'notes',
          'sheetQuests',
          'sheetCalendar',
          'sheetWeather',
          'sheetMarket',
          'sheetCraft',
          'sheetLoot',
          'sheetRoad',
          'sheetCamp',
          'sheetContacts',
          'sheetClues',
          'sheetDecisions',
        ].some((k) => history.state?.[slots.scope('ltw:offline:work:' + k, group)]?.length),
      ...spec,
      back,
      connected: () => tv.active('tv'),
      pending: [
        ...window.Satchel.pending(),
        ...window.QuestSheet.pending(),
        ...window.CraftPanel.pending(),
        ...window.MarketPanel.pending(),
        ...window.LootPanel.pending(),
        ...window.RoadPanel.pending(),
        ...window.CampPanel.pending(),
        ...window.WeatherPanel.pending(),
        ...window.ContactSheet.pending(),
        ...window.ClueSheet.pending(),
        ...window.DecisionSheet.pending(),
        ...window.HeroPaths.pending(),
        ...window.SheetHealth.pending().map((key) => ({
          label: 'Здоровье · ' + heroes[key].name,
          edit: () => {
            el('panel').close();
            if (id !== key) selectHero(key);
            el('hero-card').querySelector('[data-retry]').focus();
          },
        })),
      ],
    });
    const button = document.querySelector('[data-detach]');
    if (button) {
      if (lan) button.textContent = 'Войти по коду';
      button.hidden = connection !== 'lost' || (!!lan && !lan.ended());
      button.onclick = () => {
        leave();
        if (!linked()) backup(back);
      };
    }
  }
  const specialties = { finn: 'athletics', tess: 'stealth', asya: 'medicine' };
  function option(key, h) {
    const picked = lan && linked() ? lan.owns(key) : !firstVisit && id === key;
    const member = lan && !picked ? null : growth.current(key);
    if (member) h = stats.current(key);
    const skill = specialties[key];
    return `<button data-hero="${key}" ${picked ? 'aria-current="true"' : ''}>
      <img src="art/portrait-${key}.webp" alt=""><span><strong>${esc(h.name)}</strong>
      <small>${esc(h.role)} · ${esc(h.subtitle.split(' · ')[0])}${member ? ' · ур. ' + member.level : ''}</small>
      <small class="strength">${rolls.skills[skill]} ${signed(h.skills[skill])}<span data-seat-life>${lan && !picked ? '' : ' · ♥ ' + (window.SheetHealth.value(key) ?? '—') + '/' + h.hp}</span></small></span>${icon(picked ? 'check' : 'chevron')}</button>`;
  }
  function choose() {
    const d = panel(
      'Выберите героя',
      `<section data-sheet-party>
        <div class="party-strip"><strong></strong>
          <button class="subtle" data-switch>Сменить партию</button>
          <button class="subtle" data-alone>Играть отдельно</button></div>
        <div class="hero-options">${Object.entries(heroes)
          .map(([key, h]) => option(key, h))
          .join('')}</div>
        <p data-link-help></p></section>
        <button class="subtle" data-backup>${icon('shelf')} Сохранения · Резервная копия</button>`,
    );
    d.scrollTop = 0;
    updateLink(connection);
    d.querySelector('[data-switch]').onclick = () => backup(choose, true);
    d.querySelector('[data-alone]').onclick = leave;
    d.querySelector('[data-backup]').onclick = () => backup();
    if (lan && linked()) return lan.options(d, selectHero);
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
    if (!write('hero', id)) tell('Герой выбран только до перезагрузки. Скачайте копию листа.');
    render();
    el('hero-card').querySelector('.vitals').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function render() {
    const label = firstVisit ? 'Выбрать героя' : 'Сменить героя';
    el('choose-hero').querySelector('[data-pick-label]').textContent = label;
    el('choose-hero').setAttribute('aria-label', label);
    el('choose-hero').setAttribute('aria-describedby', 'sheet-connection');
    const h = stats.current(id);
    shownLevel = growth.current(id)?.level ?? 3;
    const card = el('hero-card');
    card.innerHTML = `<div class="hero-art"><img src="art/portrait-${id}.webp" alt="Портрет ${esc(h.name)}"><div class="hero-art-foot">${firstVisit ? '<button data-first-hero aria-label="Сравнить трёх героев">Выбрать<span> героя · Ася, Тэс или Финн</span></button>' : '<span class="small-star">✦</span><span>Экипаж «Чайника»</span>'}</div></div>
      <div class="hero-paper"><div class="hero-heading"><div class="running"><span>Путевой лист</span><span class="running-line"></span><span>Уровень ${shownLevel}</span></div>
      <h1>${esc(h.name)}</h1><p class="hero-byline">${esc(h.role)} · ${esc(h.subtitle.split(' · ')[0])}</p><p class="hero-role">${esc(h.description)}</p></div>
      <div class="vitals" tabindex="-1" aria-label="Здоровье, защита и скорость"><div class="hp-stat"><span class="fine">Здоровье</span><div><button aria-label="Уменьшить здоровье" data-hp="-1">−</button><button data-adjust-hp aria-haspopup="dialog" title="Урон и лечение"><strong id="hero-hp"></strong><span class="phone-only">Урон и лечение</span></button><button aria-label="Восстановить здоровье" data-hp="1">+</button></div></div><div><span class="fine">Защита</span><strong data-sheet-ac>${h.ac}</strong></div><div><span class="fine">Скорость</span><strong data-combat-speed="${h.speed}">${h.speed} <small>фт</small></strong></div></div>
      <div class="life-line"><button data-life-link="hp" data-life-temp hidden></button><button data-life-link="states" data-life-flags hidden></button></div>
      <div class="sheet-alert" data-life-alert role="status" hidden></div>
      <div class="sheet-correction"  data-correction hidden>
        <span role="status"></span><button type="button" data-undo-hp>Отменить</button>
      </div>
      <div class="sheet-alert" data-zero role="status" hidden>0 здоровья · Состояние и доступные действия определяет мастер. Проверки выполняйте по его просьбе. Свободный бросок доступен в «Кубиках».</div>
      <div class="sheet-alert" data-temporary role="alert" hidden><span></span> <button class="paper-action" data-retry>Повторить сохранение</button> <button class="paper-action" data-discard-life hidden>Сбросить</button> <button class="paper-action" data-open-pending hidden></button></div>
      <button class="act-strip" data-act-seat hidden aria-haspopup="dialog"></button><button class="strike-link" data-walk-seat aria-haspopup="dialog" aria-live="polite" hidden></button><button class="strike-link" data-strike-seat aria-haspopup="dialog" aria-live="polite" hidden></button><road-link mode="active"></road-link><loot-link mode="active"></loot-link><div class="ability-heading"><h2>Характеристики</h2><span aria-live="polite">Лично · d20</span>${prepareButton('ability')}</div>
      <div class="abilities">${h.abilities.map((a) => `<button data-ability="${a.key}" aria-label="${rolls.abilities[a.key]}, бросить d20 ${signed(a.modifier)}"><span>${rolls.abilities[a.key]}</span><b>${a.score}</b><small>${signed(a.modifier)}</small></button>`).join('')}</div>
      <button class="ef-sheet" data-sheet-effects aria-haspopup="dialog" hidden></button>
      <button data-open-growth aria-haspopup="dialog"><strong></strong><span></span>${icon('chevron')}<progress aria-label="Опыт"></progress></button>
      <button class="cal-strip" data-open-calendar aria-haspopup="dialog" aria-live="polite"></button>
      <weather-link></weather-link><camp-link></camp-link><road-link mode="idle"></road-link><loot-link mode="idle"></loot-link><div class="bag-services"><market-link></market-link><craft-link></craft-link></div><gear-link></gear-link>
      <button class="kit-opener" data-open-quests="${id}" aria-haspopup="dialog">${icon('quill')}<span>Задания и журнал<small></small></span>${icon('chevron')}</button>
      <button class="kit-opener" data-open-decisions="${id}" aria-haspopup="dialog" aria-live="polite"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 22V2M12 5H4L1 8l3 3h8m0 1h8l3 3-3 3h-8"/></svg><span>Решения и последствия<small></small></span>${icon('chevron')}</button>
      <button class="kit-opener" data-open-clues="${id}" aria-haspopup="dialog" aria-live="polite"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><span>Улики и тайны<small></small></span>${icon('chevron')}</button>
      <button class="kit-opener" data-open-contacts="${id}" aria-haspopup="dialog">${icon('people')}<span>Знакомые и обещания<small></small></span>${icon('chevron')}</button>
      <button class="kit-opener" data-open-chart aria-haspopup="dialog" aria-live="polite">${icon('map')}<span>Карта мира<small></small></span>${icon('chevron')}</button>
      <div class="life-links"><button class="kit-opener" data-life-link="states" aria-haspopup="dialog">${icon('token')} Состояния</button>
      <button class="kit-opener" data-life-link="log" aria-haspopup="dialog">${icon('clock')} Журнал здоровья</button></div>
      <button class="kit-opener" data-powers aria-haspopup="dialog">${icon('clock')} Способности и отдых ${icon('chevron')}</button>
      <div class="path-tools"><button class="kit-opener" data-my-path="${id}">${icon('compass')}<span>Мой путь</span>${icon('chevron')}</button>
      <button class="kit-opener" data-kit>${icon('shelf')} Рюкзак и заметки ${icon('chevron')}</button></div>
      <div class="player-lore">${sheetRolls(h)}<details open><summary>О герое</summary><p class="compact-role">${esc(h.description)}</p><p>${esc(h.motive)}</p><p><b>При себе.</b> ${esc(h.keepsake)}.</p></details><details><summary>Что я могу сделать</summary><ul>${h.cues.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></details></div>
      <button class="kit-opener" data-tutorial>${icon('dice')} Пробная партия · 6 шагов</button>
      <nav class="sheet-links" aria-label="Действия с листом">
        ${window.PhoneSheet.actions()}
        <button class="plate-button" data-copies>${icon('shelf')}Сохранения</button>
      </nav></div>`;
    window.StrikeSheet.refresh();
    window.ActionSheet.refresh();
    window.MoveSheet.refresh();
    window.QuestSheet.refresh();
    window.ContactSheet.refresh();
    window.ClueSheet.refresh();
    window.DecisionSheet.refresh();
    window.ChartSheet.bind();
    growth.button(card.querySelector('[data-open-growth]'), id);
    card.querySelector('[data-my-path]').onclick = () => window.PathView.open(id);
    window.PathView.refresh();
    card
      .querySelectorAll('[data-powers],[data-phone-powers]')
      .forEach((b) => (b.onclick = () => window.SheetPowers.open(id)));
    card.querySelector('[data-kit]').onclick = () => window.Satchel.open(id);
    card.querySelector('[data-tutorial]').onclick = () =>
      window.TableRehearsal.open(false, () => el('panel').close());
    const prompt = card.querySelector('[data-first-hero]');
    if (prompt) prompt.onclick = choose;
    window.PhoneSheet.bind(card, id, dice);
    card.querySelector('[data-copies]').onclick = () => backup(() => el('panel').close());
    window.SheetHealth.bind(id, selectHero);
    card.querySelectorAll('[data-prepare-check]').forEach((toggle) => {
      const group = toggle.dataset.prepareCheck;
      const skills = group === 'skill';
      const buttons = card.querySelectorAll('[data-' + group + ']');
      function mode(ask) {
        toggle.setAttribute('aria-pressed', String(ask));
        toggle.innerHTML = icon('dice') + (ask ? 'Отмена' : 'Настроить');
        if (skills)
          card.querySelector('.skill-actions p').textContent = ask
            ? 'Выберите навык'
            : 'd20 · сразу себе';
        else
          card.querySelector('.ability-heading > span').textContent = ask
            ? 'Выберите'
            : 'Лично · d20';
        for (const b of buttons) {
          b.setAttribute(
            'aria-description',
            ask ? 'Выбрать показ перед броском' : 'Личный бросок d20',
          );
          b.toggleAttribute('data-preparing', ask);
        }
      }
      toggle.onclick = () => mode(toggle.getAttribute('aria-pressed') !== 'true');
      for (const b of buttons) {
        const key = b.dataset[group];
        b.onclick = () => {
          if (toggle.getAttribute('aria-pressed') === 'true') {
            mode(false);
            dice({ selected: key });
          } else void rolls.play(rolls.create(id, 20, 1, rolls.bonus(stats.current(id), key), key));
        };
      }
    });

    card.querySelector('#weapons .sheet-rolls').onclick = (event) => {
      const b = event.target.closest('button');
      if (!b || b.disabled) return;
      const prepared = window.EffectRolls.prepare(id, b.dataset);
      if (prepared) dice(prepared);
    };
    window.SheetWeapons.refresh(card, h);
  }
  window.addEventListener('inventory-change', () => {
    const card = el('hero-card');
    const b = card.querySelector('[data-open-growth]');
    if (!b) return;
    const level = growth.current(id)?.level ?? 3;
    if (level === shownLevel) {
      window.SheetWeapons.refresh(card, stats.current(id));
      return growth.button(b, id);
    }
    const details = ['skills', 'weapons'].filter((k) => el(k)?.open);
    const top = window.scrollY;
    render();
    for (const k of details) el(k).open = true;
    window.scrollTo(0, top);
    window.dispatchEvent(new Event('hero-advanced'));
  });
  window.addEventListener('storage', window.PathView.refresh);
  window.addEventListener('focus', window.PathView.refresh);
  window.TableResume.bind('player', backup);
  el('choose-hero').onclick = choose;
  el('dice-open').onclick = () => dice();
  render();
  updateLink(connection);
  if (slots.arrived()) choose();
})();
