// A proposal describes a rule. Only the book supplies faces and current saves.
(() => {
  const phase = (v) => v === 'start' || v === 'end';
  const dice = [4, 6, 8, 10, 12];
  const num = (n, max, min = 0) => globalThis.StrikeRules.num(n, max, min);
  const fields = (v, ...keys) => globalThis.StrikeRules.shape(v, ...keys);
  const due = (p, when) => p.when === when || p.save?.when === when;
  function valid(p) {
    if (
      !fields(p, 'op', 'when', 'count', 'die', 'plus', 'save') ||
      !phase(p.when) ||
      !['damage', 'heal', 'save'].includes(p.op) ||
      !num(p.count, 12) ||
      !dice.includes(p.die) ||
      !num(p.plus, 999)
    )
      return false;
    const s = p.save;
    if (
      s !== null &&
      !(
        fields(s, 'stat', 'dc', 'when', 'pass') &&
        typeof s.stat === 'string' &&
        Object.hasOwn(globalThis.AreaRules.stats, s.stat) &&
        num(s.dc, 30, 1) &&
        phase(s.when) &&
        (s.pass === 'end' ||
          (p.op === 'damage' && s.when === p.when && ['skip', 'half'].includes(s.pass)))
      )
    )
      return false;
    return p.op === 'save'
      ? p.count === 0 && p.plus === 0 && s?.when === p.when
      : p.count + p.plus > 0;
  }
  const optional = (c) => !Object.hasOwn(c, 'pulse') || valid(c.pulse);
  const keys = (c) => (Object.hasOwn(c, 'pulse') ? ['pulse'] : []);
  function outcome(p, when, check, faces, stone) {
    const s = p.save;
    const result = check ? globalThis.AreaRules.result(check, s.dc, 0, 'none') : null;
    const ended = !!(result?.ok && s.pass === 'end');
    const applies = p.op !== 'save' && p.when === when;
    const blocked = !!(result?.ok && s.pass !== 'half');
    const raw = applies && !blocked ? globalThis.AreaRules.sum(faces) + p.plus : 0;
    const half = !!(applies && result?.ok && s.pass === 'half');
    const resist = applies && p.op === 'damage' && stone;
    return {
      ended,
      applies,
      blocked,
      raw,
      half,
      resist,
      amount: Math.floor(raw / (half ? 2 : 1) / (resist ? 2 : 1)),
      ...(result ? { ok: result.ok, total: result.total, roll: result.roll } : {}),
    };
  }
  const delta = (p, amount, from, buffer, cap) => {
    if (p.op === 'heal') return { after: Math.min(cap, from + amount), temp: buffer };
    return {
      after: Math.max(0, from - Math.max(0, amount - buffer)),
      temp: Math.max(0, buffer - amount),
    };
  };
  globalThis.PulseRules = { dice, fields, num, phase, due, valid, optional, keys, outcome, delta };
})();
