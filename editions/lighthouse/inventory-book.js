// One durable write changes both bags, their receipt and the team's ledger.
// The LAN relay gets a snapshot only after the browser has accepted the write.
(() => {
  const rules = window.TradeRules,
    heroes = window.LighthouseHeroes;
  const { write, exclusive, esc, storageKey, tell } = window.AtTable;
  const key = 'inventory',
    answering = new Map();
  let acknowledged, redraw;
  const valid = (d) =>
    rules.valid(d) &&
    window.SpellBook.linked(d) &&
    window.CharmState.linked(d) &&
    (!d.adventure?.road?.live || !!d.adventure.road.guide);
  function read() {
    const value = localStorage.getItem(storageKey(key));
    if (value === null) return null;
    const saved = JSON.parse(value);
    if (!valid(saved)) throw new Error('inventory');
    return saved;
  }
  function state() {
    try {
      return read() ?? rules.fresh(heroes);
    } catch {
      return null;
    }
  }
  const extension = {
    key,
    version: (d) =>
      d?.charms?.beats
        ? 35
        : d?.charms
          ? 34
          : d?.powers?.asya?.magic
            ? 32
            : d?.gear
              ? window.GearRules.version(d.gear)
              : d?.craft
                ? 22
                : d?.market
                  ? 21
                  : d?.adventure?.loot
                    ? 20
                    : d?.adventure?.road
                      ? 19
                      : d?.adventure?.camp
                        ? 18
                        : d?.adventure?.weather
                          ? 17
                          : d?.adventure?.clock
                            ? 16
                            : d?.decisions
                              ? 15
                              : d?.clues
                                ? 14
                                : d?.contacts
                                  ? 13
                                  : d?.adventure
                                    ? 11
                                    : d?.growth
                                      ? 10
                                      : d?.life
                                        ? 9
                                        : d?.powers
                                          ? 8
                                          : 7,
    valid,
    snapshot: read,
    entry: (d) => window.TableBackup.entry(key, d),
    describe: (d) =>
      'Казна · ' +
      d.purse.coins +
      ' · Вещей в рюкзаках · ' +
      Object.values(d.bags).reduce((n, b) => n + b.items.length, 0) +
      (d.charms ? ' · Эффекты заклинаний · ' + window.CharmState.list(d).length : '') +
      (d.gear ? ' · ' + window.GearView.describe(d.gear) : '') +
      (d.craft ? ' · ' + window.CraftView.describe(d.craft) : '') +
      (d.market ? ' · ' + window.MarketView.describe(d.market) : '') +
      (d.powers ? ' · Способности героев' : '') +
      (d.powers?.asya?.magic?.focus
        ? ' · ' + window.SpellRules.summary(d.powers.asya.magic.focus)
        : '') +
      (d.life ? ' · Здоровье и состояния' : '') +
      (d.growth ? ' · ' + window.GrowthStats.describe(d.growth) : '') +
      (d.adventure ? ' · ' + window.QuestView.describe(d.adventure) : '') +
      (d.contacts ? ' · ' + window.ContactView.describe(d.contacts) : '') +
      (d.decisions ? ' · ' + window.DecisionView.describe(d.decisions) : '') +
      (d.clues ? ' · ' + window.ClueView.describe(d.clues) : ''),
  };
  function changed() {
    redraw?.();
    window.dispatchEvent(new Event('inventory-change'));
  }
  async function commit(by, change, id) {
    let error = 'save';
    await exclusive(() => {
      const before = state();
      if (!before) return;
      if (change?.type === 'act') {
        error = window.ActionBook.request(before, by, change, id);
        return;
      }
      if (
        change?.type === 'power' &&
        ['use', 'undo'].includes(change.op) &&
        (window.ActionBook.power(by) || (change.op === 'undo' && window.ActionLedger.snapshot()))
      ) {
        error = window.ActionBook.applyPower(before, by, change, id);
        return;
      }
      if (change?.type === 'walk') {
        error = window.MoveBook.request(before, by, change, id);
        return;
      }
      if (change?.type === 'strike') {
        error = window.StrikeBook.receive(before, by, change, id);
        return;
      }
      if (
        (change.type === 'life' || (change.type === 'growth' && change.op === 'take')) &&
        !before.life?.[by] &&
        !id
      )
        before.life = { ...before.life, [by]: window.BookLife.seed(by) };
      const result = window.SpellBook.change(before, by, change, id);
      if (result.error) {
        error = result.error;
        return;
      }
      if (result.next === before || write(key, result.next)) {
        error = null;
        changed();
        if (
          id &&
          ['decision', 'clue'].includes(change.type) &&
          result.next !== before &&
          !document.querySelector('dialog[open]')
        )
          tell(
            window.QuestForm.actor(by) +
              ' · ' +
              (change.type === 'clue'
                ? window.ClueView.notice(result.next.clues)
                : 'Решения и последствия · ' + window.DecisionView.describe(result.next.decisions)),
          );
        if (
          id &&
          change.type === 'contact' &&
          result.next !== before &&
          !document.querySelector('dialog[open]')
        )
          tell(
            window.QuestForm.actor(by) + ' · ' + window.ContactView.notice(result.next.contacts),
          );
        if (
          id &&
          ['craft', 'market', 'loot', 'road', 'camp', 'calendar', 'quest'].includes(change.type) &&
          result.next !== before &&
          !document.querySelector('dialog[open]')
        )
          tell(
            window.QuestForm.actor(by) +
              (change.type === 'craft'
                ? ' · ' +
                  (change.op === 'plan'
                    ? 'План работы обновлён'
                    : window.CraftView.receipt(result.next.craft.log[0]))
                : change.type === 'market'
                  ? change.op === 'ask'
                    ? ' · Просит оценить вещь'
                    : change.op === 'dismiss'
                      ? ' · Просьба отозвана'
                      : ' · ' + window.MarketView.receipt(result.next.market.log[0])
                  : change.type === 'loot'
                    ? change.op === 'search'
                      ? ' · Поиск добычи обновлён'
                      : ' · Заявка на трофеи обновлена'
                    : change.type === 'road'
                      ? ' · Встреча в пути · ' +
                        (change.op === 'roll' ? 'Бросок учтён' : 'Действие обновлено')
                      : change.type === 'camp'
                        ? ' · ' + result.next.adventure.camp.log[0].text.slice(0, 85)
                        : change.type === 'calendar'
                          ? ' · Расписание обновлено'
                          : ' · Задания и журнал · ' +
                            result.next.adventure.history[0].label.slice(0, 70)),
          );
      }
    });
    return error;
  }
  function snapshot() {
    const d = state();
    // Omit even the unopened card from the loopback transport.
    const inventory = d?.adventure?.road?.guide
      ? { ...d, adventure: window.RoadRules.visible(d.adventure) }
      : d;
    // The active book projects only the rows visible to the individual seat.
    if (inventory?.charms) delete inventory.charms;
    const results = [];
    for (const [id, error] of answering) if (error !== undefined) results.push({ id, error });
    return { results, ...(d && d.seq === acknowledged ? {} : { inventory }) };
  }
  function accept({ revision, requests }) {
    acknowledged = revision;
    for (const id of answering.keys()) if (!requests.some((q) => q.id === id)) answering.delete(id);
    for (const { id, by, change } of requests) {
      if (answering.has(id)) continue;
      answering.set(id, undefined);
      void commit(by, change, id).then((error) => {
        answering.set(id, error);
        window.TableLAN.refresh();
      });
    }
  }
  function mount(area) {
    if (!state()) return tell('Не удалось прочитать запасы команды. Проверьте копию книги.');
    area.innerHTML = `<section class="cargo cargo-book">
      <div class="cargo-title"><h3>Рюкзаки и казна</h3><button class="paper-action" data-coins-link></button></div>
      <p class="cargo-hint">${window.TableLAN?.active() ? 'Изменения появятся на листах. Вещи видят мастер и их владелец, казну — вся команда.' : 'Это записи книги. Для связи с телефонами откройте доступ в «Устройствах». Файлы листов с диска ведутся отдельно.'}</p>
      <camp-link mode="stock"></camp-link><loot-link></loot-link><div class="bag-services"><market-link></market-link><craft-link></craft-link></div>
      <div class="cargo-tabs">${rules.seats.map((k) => `<button class="paper-action" data-bag="${k}"><img src="art/portrait-${k}.webp" alt=""><span>${esc(heroes[k].name.split(' ')[0])}<small></small></span></button>`).join('')}</div>
      <gear-link></gear-link><div class="cargo-desk"><div>
        <h4 data-owner></h4>
        ${window.CargoView.filter}
        <div data-items></div>
        ${window.CargoView.form(false)}
      </div><div><details open data-exchange></details></div></div></section>`;
    const find = (s) => area.querySelector(s);
    const buttons = area.querySelectorAll('[data-bag]');
    let id = rules.seats[0],
      active;
    const current = () => ({ ...rules.view(active, id), moves: active.moves });
    const actions = window.CargoView.bind(
      area,
      () => id,
      current,
      async (change) => {
        const error = await commit(id, change);
        if (!error) window.TableLAN?.refresh();
        return error;
      },
    );
    redraw = () => {
      if (!area.isConnected) return;
      const d = state();
      if (!d) return;
      active = d;
      for (const b of buttons) {
        const k = b.dataset.bag;
        b.setAttribute('aria-pressed', String(k === id));
        b.querySelector('small').textContent = 'Позиций · ' + d.bags[k].items.length;
      }
      find('[data-owner]').textContent = heroes[id].name;
      actions.refresh();
      find('gear-link').refresh();
    };
    buttons.forEach(
      (b) =>
        (b.onclick = () => {
          if (actions.busy()) return;
          id = b.dataset.bag;
          find('[data-search]').value = '';
          find('[data-new-item]').reset();
          redraw();
        }),
    );
    redraw();
  }
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey(key)) changed();
  });
  window.BookInventory = { changed, extension, accept, snapshot, mount, state, commit };
})();
