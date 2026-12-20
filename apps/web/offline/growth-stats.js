// Project the published level-three sheet. Keep the printed source immutable
// so switching parties, changing seats and opening an old file all start clean.
(() => {
  const r = window.GrowthRules;
  const abilities = {
    str: ['athletics'],
    dex: ['acrobatics', 'sleight-of-hand', 'stealth'],
    int: ['arcana', 'history', 'investigation', 'nature', 'religion'],
    wis: ['animal-handling', 'insight', 'medicine', 'perception', 'survival'],
    cha: ['deception', 'intimidation', 'performance', 'persuasion'],
  };
  const features = {
    finn: {
      4: 'Второе дыхание · до 3 применений',
      5: 'Две атаки за действие «Атака» и тактический сдвиг',
    },
    tess: { 4: 'Улучшение характеристик', 5: 'Скрытая атака 3d6, хитрый удар и увертливость' },
    asya: { 4: 'Ещё одна ячейка 2-го круга', 5: 'Две ячейки 3-го круга и опаляющая нежить' },
  };
  const short = (id) => window.LighthouseHeroes[id].name.split(' ')[0];
  function hero(id, d = r.initial()) {
    const base = window.LighthouseHeroes[id];
    if (!base || d.level === 3) return base;
    const delta = {};
    const list = base.abilities.map((a) => {
      const score = a.score + d.boost.filter((k) => k === a.key).length;
      const modifier = Math.floor(score / 2) - 5;
      delta[a.key] = modifier - a.modifier;
      return { ...a, score, modifier };
    });
    const skills = { ...base.skills };
    for (const [key, names] of Object.entries(abilities)) {
      const original = base.abilities.find((a) => a.key === key).modifier;
      for (const name of names) {
        const training = (base.skills[name] - original) / 2;
        skills[name] += delta[key] + (d.level === 5 ? training : 0);
      }
    }
    const weapons = base.weapons.map((w) => ({
      ...w,
      damage: { ...w.damage, bonus: w.damage.bonus + delta[id === 'tess' ? 'dex' : 'str'] },
    }));
    return {
      ...base,
      hp: r.cap(id, d),
      ac: base.ac + delta.dex,
      abilities: list,
      skills,
      weapons,
      subtitle: base.subtitle.split(' · ')[0] + ' · Уровень ' + d.level,
    };
  }

  // Start from an immutable level projection on every refresh. Equipment never
  // edits earned scores, HP limits, or receipts for previous rolls.
  const level = (id) =>
    window.BookInventory
      ? window.BookInventory.state()?.growth?.[id]
      : (window.SheetGrowth?.current(id) ?? undefined);
  function inventory(id) {
    if (window.BookInventory) return window.BookInventory.state()?.gear;
    if (window.TableLAN) return window.SheetInventory.current(id)?.gear;
    if (window.NotebookSheet?.standalone()) {
      try {
        return window.GearConnection?.extension.snapshot();
      } catch {
        return undefined;
      }
    }
  }
  function loadout(id, row, d = r.initial()) {
    const base = hero(id, d),
      mastery = d.level === 5 ? 3 : 2;
    const worn = row.pieces.filter((p) => p.on && p.hp),
      delta = {},
      bonuses = {};
    for (const k of Object.keys(window.EffectRules.bounds)) {
      const local = k === 'attack' || k === 'damage';
      bonuses[k] = worn.reduce(
        (n, p) => n + (local && (p.base || p.effect?.weapon) ? 0 : (p.effect?.[k] ?? 0)),
        0,
      );
    }
    const list = base.abilities.map((a) => {
      const score = Math.min(20, Math.max(1, a.score + bonuses[a.key]));
      const modifier = Math.floor(score / 2) - 5;
      delta[a.key] = modifier - a.modifier;
      return { ...a, score, modifier };
    });
    const skills = { ...base.skills };
    for (const [key, names] of Object.entries(abilities))
      for (const name of names) skills[name] += delta[key];
    const armed = worn.some((p) => p.base || p.effect?.weapon);
    const weapons = [];
    for (const p of row.pieces) {
      const on = p.on && p.hp > 0,
        e = on ? p.effect : undefined;
      if (!p.base && !e?.weapon) continue;
      const ability = p.base ? (id === 'tess' ? 'dex' : 'str') : e.ability;
      const mod = list.find((a) => a.key === ability).modifier;
      const printed = base.weapons.find((w) => w.weaponId === p.base)?.damage;
      const ownAttack = e?.attack ?? 0,
        ownDamage = e?.damage ?? 0;
      const dice = printed ?? {
        count: e.weapon === '2d6' ? 2 : 1,
        sides: Number(e.weapon.slice(-1)),
      };
      weapons.push({
        range: e?.range,
        weaponId: p.base || 'item-' + p.id,
        name: p.name,
        id: p.id,
        slot: p.slot,
        on,
        broken: !p.hp,
        // Legacy printed shortcuts still allow a basic roll before tracking a weapon.
        disabled: !p.hp || (!on && (armed || !!p.effect)),
        ability,
        mod,
        mastery,
        ownAttack,
        ownDamage,
        attack: mod + mastery + bonuses.attack + ownAttack,
        damage: {
          ...dice,
          bonus: (printed ? printed.bonus + delta[ability] : mod) + bonuses.damage + ownDamage,
        },
      });
    }
    return {
      ...base,
      ac: Math.max(1, base.ac + delta.dex + bonuses.ac),
      abilities: list,
      skills,
      weapons: weapons.sort(
        (a, b) => Number(b.on && b.slot === 'weapon') - Number(a.on && a.slot === 'weapon'),
      ),
      equipment: { base, mastery, bonuses, delta, worn },
    };
  }
  function forGear(id, gear, d = level(id)) {
    const mods = window.BookInventory
      ? window.CharmState?.mods(window.BookInventory.state(), id)
      : window.ActionSheet?.personal(id)?.charms?.mods;
    return enchanted(loadout(id, window.GearRules.row(gear, id), d), mods);
  }
  function enchanted(h, m) {
    if (m?.defense !== undefined) m = { ...m, ac: m.defense };
    if (!m || (!m.ac && !m.hit && !m.damage)) return h;
    return {
      ...h,
      ac: Math.max(1, h.ac + m.ac),
      charms: m,
      weapons: h.weapons.map((w) => ({
        ...w,
        attack: w.attack + m.hit,
        damage: { ...w.damage, bonus: w.damage.bonus + m.damage },
      })),
    };
  }
  const forRecord = (id, data) =>
    enchanted(
      loadout(id, window.GearRules.row(data?.gear, id), data?.growth?.[id]),
      window.CharmState?.mods(data, id),
    );
  const current = (id) =>
    window.BookInventory ? forRecord(id, window.BookInventory.state()) : forGear(id, inventory(id));
  const labels = (boost) =>
    [...new Set(boost)]
      .map((k) => window.TableRolls.abilities[k] + ' +' + boost.filter((v) => v === k).length)
      .join(', ');
  function describe(data) {
    return Object.entries(data)
      .map(([id, d]) => short(id) + ' · ур. ' + d.level + ' · опыт ' + d.xp)
      .join(' · ');
  }
  const needed = (d) =>
    d.level === 5
      ? 'Предел приключения'
      : r.ready(d)
        ? 'Доступен уровень ' + (d.level + 1)
        : 'До уровня ' + (d.level + 1) + ' · ' + (r.floors[d.level + 1] - d.xp);
  function history(item, d) {
    if (item.op === 'take')
      return (
        'Уровень ' + item.level + ' · ' + (item.level === 4 ? labels(d.boost) : 'мастерство +3')
      );
    const tag = { award: 'Опыт', set: 'Поправка', milestone: 'За этап' }[item.op];
    const delta = item.after - item.before;
    return (
      tag +
      ' ' +
      window.AtTable.signed(delta) +
      ' · ' +
      item.before +
      ' → ' +
      item.after +
      (item.note ? ' · ' + item.note : '')
    );
  }
  function improvements(id, d, boost, health) {
    const after = r.nextLevel(d, boost);
    const gear = inventory(id),
      a = forGear(id, gear, d),
      b = forGear(id, gear, after);
    const hp = health?.hp ?? a.hp;
    const lines = ['Здоровье ' + hp + '/' + a.hp + ' → ' + (hp + b.hp - a.hp) + '/' + b.hp];
    for (const [index, stat] of b.abilities.entries()) {
      const old = a.abilities[index];
      if (old.score !== stat.score)
        lines.push(
          window.TableRolls.abilities[stat.key] +
            ' ' +
            old.score +
            ' → ' +
            stat.score +
            ' (модификатор ' +
            window.AtTable.signed(stat.modifier) +
            ')',
        );
    }
    if (a.ac !== b.ac) lines.push('Защита ' + a.ac + ' → ' + b.ac);
    if (a.weapons.some((w, i) => w.damage.bonus !== b.weapons[i].damage.bonus))
      lines.push('Урон оружия +1');
    if (a.weapons.some((w, i) => w.attack !== b.weapons[i].attack)) lines.push('Атака оружием +1');
    if (after.level === 5) lines.push('Бонус мастерства +2 → +3');
    if (id !== 'tess' || after.level === 5) lines.push(features[id][after.level]);
    const skills = Object.keys(a.skills)
      .filter((k) => a.skills[k] !== b.skills[k])
      .map((k) => window.TableRolls.skills[k] + ' ' + window.AtTable.signed(b.skills[k]));
    if (skills.length) lines.push('Навыки · ' + skills.join(', '));
    return lines;
  }
  window.GrowthStats = {
    short,
    hero,
    current,
    forRecord,
    inventory,
    forGear,
    loadout,
    level,
    needed,
    history,
    labels,
    improvements,
    features,
    describe,
  };
})();
