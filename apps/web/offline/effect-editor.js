(() => {
  const r = window.GearRules,
    e = window.EffectRules,
    v = window.EffectView;
  const { esc, signed } = window.AtTable;
  const labels = {
    range: 'Дальность оружия',
    ...window.TableRolls.abilities,
    ac: 'Защита',
    attack: 'Атака',
    damage: 'Урон',
  };
  const presets = {
    enchant: ['Оружие +1', { attack: 1, damage: 1 }],
    shield: ['Щит', { ac: 2 }],
    armor: ['Доспех', { ac: 3 }],
    ring: ['Кольцо силы', { str: 2 }],
    sword: ['Меч', { ability: 'str', weapon: 'd8' }],
    bow: ['Лук', { ability: 'dex', weapon: 'd6', range: 'bow' }],
    clear: ['Сбросить', {}],
  };
  const select = (k, entries, initial) =>
    `<label>${labels[k] ?? 'Оружие и кубик урона'}<select data-effect-field="${k}">${entries.map(([value, label]) => `<option value="${value}" ${value === initial ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`;
  function editor(p) {
    const effect = p.effect ?? {},
      can = !p.base && e.hand(p.slot);
    const field = (k) => {
      const max = e.bounds[k];
      return select(
        k,
        Array.from({ length: max * 2 + 1 }, (_, i) => [i - max, i === max ? '0' : signed(i - max)]),
        effect[k] ?? 0,
      );
    };
    const profile = can
      ? select(
          'weapon',
          [
            ['', 'Без своего броска'],
            ...['str', 'dex'].flatMap((k) =>
              e.dice.map((d) => [k + '-' + d, labels[k] + ' · ' + d]),
            ),
          ],
          effect.weapon ? effect.ability + '-' + effect.weapon : '',
        )
      : '';
    const options = p.base ? ['enchant'] : can ? ['sword', 'bow', 'shield'] : ['armor', 'ring'];
    return `<h3>${esc(window.GearView.tag(p))}</h3><small>${r.slots[p.slot]} · ${p.on ? 'Надето' : 'В запасе · Эффект включится при надевании'}</small>
      <div class="ef-presets">${[...options, 'clear'].map((k) => `<button data-effect-preset="${k}">${presets[k][0]}</button>`).join('')}</div>
      ${profile}${can ? select('range', Object.entries(window.SightView.ranges), effect.range ?? 'melee') : ''}<div class="ef-fields">${['ac', 'attack', 'damage'].map(field).join('')}</div>
      <small data-effect-help></small>
      <h4>Поправка к значению характеристики</h4>
      <div class="ef-fields">${Object.keys(window.TableRolls.abilities).map(field).join('')}</div>
      <small>Характеристики от 1 до 20. Ловкость меняет защиту. Здоровье остаётся прежним.</small>`;
  }
  function preset(root, k) {
    const data = presets[k][1];
    for (const f of root.querySelectorAll('[data-effect-field]')) {
      const name = f.dataset.effectField;
      f.value =
        name === 'weapon'
          ? data.weapon
            ? data.ability + '-' + data.weapon
            : ''
          : (data[name] ?? (name === 'range' ? 'melee' : 0));
    }
  }
  function read(root, p) {
    const effect = {};
    for (const f of root.querySelectorAll('[data-effect-field]')) {
      const k = f.dataset.effectField;
      if (k === 'weapon') {
        if (f.value) [effect.ability, effect.weapon] = f.value.split('-');
      } else if (k === 'range') {
        f.disabled = !effect.weapon;
        if (effect.weapon && f.value !== 'melee') effect.range = f.value;
      } else if (f.value !== '0') effect[k] = Number(f.value);
    }
    root.querySelector('[data-effect-help]').textContent =
      p.base || effect.weapon
        ? 'Атака и урон только этим оружием. К атаке прибавится мастерство.'
        : 'Поправки к атаке и урону действуют на всё оружие. Свойства закрепляют место вещи.';
    return effect;
  }
  function preview(by, data, c, level) {
    // Exercise the actual swap, break or repair on an isolated owner snapshot.
    const snapshot = structuredClone({
      seq: data.gear.seq + 1,
      gear: data.gear,
      bags: { [by]: data.bag },
    });
    const issue = r.apply(snapshot, by, c, true);
    if (issue) return [];
    const stats = window.GrowthStats;
    const lines = v.changes(
      stats.forGear(by, data.gear, level),
      stats.forGear(by, snapshot.gear, level),
    );
    if (c.op === 'effect' && !lines.length) lines.push('Сейчас итоговые значения не изменятся.');
    return lines;
  }
  window.EffectEditor = { editor, preset, read, preview };
})();
