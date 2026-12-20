// Table-agreed temporary modifiers. The client sends a kind, never an amount.
(() => {
  const kinds = {
    ward: ['Защита +2', 'ac', 2],
    frail: ['Защита −2', 'ac', -2],
    aim: ['Атаки оружием +2', 'hit', 2],
    haze: ['Атаки оружием −2', 'hit', -2],
    power: ['Урон оружия +2', 'damage', 2],
    guard: ['Спасброски +2', 'save', 2],
    hex: ['Спасброски −2', 'save', -2],
    slow: ['Скорость −10 фт', 'slow', 1],
    root: ['Скорость 0', 'root', 1],
    note: ['Только срок', 'note', 0],
  };
  const fields = (v, ...keys) => globalThis.StrikeRules.shape(v, ...keys);
  const num = (v, max = Number.MAX_SAFE_INTEGER, min = 1) =>
    globalThis.StrikeRules.num(v, max, min);
  const kind = (k) => typeof k === 'string' && Object.hasOwn(kinds, k);
  const validName = (s) => globalThis.SpellRules.custom(s) && s.toLowerCase() !== 'огненный шар';
  const pulse = globalThis.PulseRules;
  const impact = (v) =>
    fields(v, 'kind', 'span', ...pulse.keys(v ?? {})) &&
    pulse.optional(v) &&
    kind(v.kind) &&
    num(v.span, 600);
  const command = (c) => {
    if (c?.key === 'charmCancel') return fields(c, 'key');
    if (c?.key === 'charmEnd') return fields(c, 'key', 'n') && num(c.n);
    return (
      c?.key === 'charm' &&
      fields(
        c,
        'key',
        'name',
        'to',
        'kind',
        'span',
        'price',
        'circle',
        'focus',
        'replace',
        ...pulse.keys(c),
      ) &&
      pulse.optional(c) &&
      validName(c.name) &&
      kind(c.kind) &&
      num(c.to, 4, 0) &&
      num(c.span, 600) &&
      typeof c.focus === 'boolean' &&
      typeof c.replace === 'boolean' &&
      (!c.replace || c.focus) &&
      (c.price === 'mark'
        ? c.circle === 0 && !c.replace
        : ['spellMain', 'spellBonus'].includes(c.price) && num(c.circle, 3))
    );
  };
  function mods(rows) {
    const m = { ac: 0, hit: 0, damage: 0, save: 0, slow: 0, root: 0 };
    for (const k of new Set(rows.map((t) => t.kind))) {
      const [, field, n] = kinds[k];
      if (n) m[field] += n;
    }
    return m;
  }
  const title = (k) => kinds[k][0];
  const duration = (n) => n + ' р. · ' + globalThis.SpellRules.duration({ left: n });
  const errors = {
    charmStale: 'Условия изменились. Проверьте эффект и ход.',
    charmBusy: 'Сначала завершите атаку или перемещение.',
    charmTarget: 'Цель недоступна. Проверьте расстояние и видимость.',
    charmWait: 'Предложение уже у мастера.',
    charmLimit: 'Достигнут предел активных эффектов. Снимите завершённые.',
  };
  globalThis.CharmRules = {
    kinds,
    kind,
    title,
    validName,
    num,
    fields,
    command,
    impact,
    mods,
    duration,
    errors,
  };
})();
