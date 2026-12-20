// The printed cleric has two spells. Custom effects remain a table ruling.
// A request contains choices only. The book supplies all rolls and modifiers.
(() => {
  const casts = ['area', 'word', 'sense', 'spellMain', 'spellBonus'];
  const usesSlot = (k) => casts.includes(k) || k === 'heal' || k === 'detect';
  const { spells } = globalThis.PowerRules;
  const form = (v, ...keys) => globalThis.StrikeRules.shape(v, ...keys);
  const num = (v, max, min = 1) => globalThis.StrikeRules.num(v, max, min);
  const text = (v, n) =>
    typeof v === 'string' && !!v && v === v.trim() && v.length <= n && !/[\p{Cc}\p{Cf}]/u.test(v);
  const custom = (name) =>
    text(name, 40) && !spells.some((v) => v.toLowerCase() === name.toLowerCase());
  const dc = (n) => Math.min(30, Math.max(10, Math.floor(n / 2)));
  const signed = (n) => (n >= 0 ? '+' : '−') + Math.abs(n);
  function healing(circle, mod, roll) {
    const dice = Array.from({ length: circle * 2 }, () => roll(4));
    return {
      dice,
      total: Math.max(
        0,
        dice.reduce((n, v) => n + v, mod),
      ),
    };
  }
  function command(c) {
    if (c?.key === 'endFocus') return form(c, 'key');
    if (c?.key === 'area' || !casts.includes(c?.key) || !num(c.circle, 3)) return false;
    if (c.key === 'word') return form(c, 'key', 'circle', 'target') && num(c.target, 2, 0);
    if (typeof c.replace !== 'boolean') return false;
    if (c.key === 'sense') return form(c, 'key', 'circle', 'replace');
    return (
      form(c, 'key', 'circle', 'name', 'rounds', 'replace') &&
      custom(c.name) &&
      num(c.rounds, 600, 0) &&
      (!c.replace || !!c.rounds)
    );
  }
  const focus = (f) =>
    form(f, 'name', 'left') &&
    (f.name === spells[1] ? num(f.left, 100) : custom(f.name) && num(f.left, 600));
  function valid(m) {
    return (
      (form(m, 'focus', 'note') ||
        (form(m, 'focus', 'note', 'rewind') &&
          form(m.rewind, 'version', 'before') &&
          num(m.rewind.version, Number.MAX_SAFE_INTEGER) &&
          focus(m.rewind.before))) &&
      (m.focus === null || focus(m.focus)) &&
      text(m.note, 230)
    );
  }
  function duration(f) {
    if (f.left % 10 === 0) return f.left / 10 + ' мин';
    const seconds = f.left * 6;
    return (seconds >= 60 ? Math.floor(seconds / 60) + ' мин ' : '') + (seconds % 60) + ' с';
  }
  const notice = (m) => (m?.note?.startsWith('Концентрация') ? m.note : '');
  const summary = (f) => (f ? 'Концентрация · ' + f.name + ' · ' + duration(f) : '');
  const used = (b) => b.spent.some(usesSlot);
  function reason(b, key) {
    if (b.reason) return b.reason;
    if (!b.active) return 'Дождитесь своего хода';
    if (used(b)) return 'Ячейка уже потрачена в этот ход';
    const A = globalThis.ActionRules;
    return A.available(b, key) ? '' : A.names[A.slot(key)] + ' уже потрачено';
  }
  const errors = {
    spellBlocked: 'Выберите доступную цель и ячейку. Проверьте свой ход.',
    spellFull: 'Здоровье цели уже полное. Ячейка сохранена.',
    spellReplace: 'Сначала подтвердите замену концентрации.',
    spellTurn: 'В бою откройте «Заклинания» в действиях своего хода.',
  };
  globalThis.SpellRules = {
    casts,
    usesSlot,
    used,
    reason,
    dc,
    healing,
    signed,
    custom,
    command,
    valid,
    duration,
    notice,
    summary,
    errors,
  };
})();
