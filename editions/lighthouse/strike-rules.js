// The seat can name an offered target and its own weapon, never a roll or HP.
(() => {
  const shape = (v, ...keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const num = (v, max, min = 0) => Number.isSafeInteger(v) && v >= min && v <= max;
  const command = (c) =>
    c?.type === 'strike' &&
    typeof c.token === 'string' &&
    /^[a-f0-9]{32}$/.test(c.token) &&
    (c.pass === true
      ? shape(c, 'type', 'token', 'pass')
      : shape(c, 'type', 'token', 'target', 'weapon') &&
        num(c.target, 4) &&
        num(c.weapon, Number.MAX_SAFE_INTEGER, 1));
  const weapon = (w) =>
    shape(w, 'hit', 'count', 'sides', 'bonus') &&
    num(w.hit, 20, -20) &&
    num(w.bonus, 20, -20) &&
    [4, 6, 8].includes(w.sides) &&
    (w.count === 1 || (w.count === 2 && w.sides === 6));
  function verdict({ profile, ac, dice, extra, adv }) {
    const face = adv === 1 ? Math.max(...dice) : Math.min(...dice);
    const total = face + profile.hit + extra;
    const outcome = face === 20 ? 'critical' : face === 1 || total < ac ? 'miss' : 'hit';
    return { face, total, outcome };
  }
  const size = (r) => ({ miss: 0, hit: 1, critical: 2 })[verdict(r).outcome] * r.profile.count;
  function result(r) {
    const check = verdict(r);
    return {
      ...check,
      damage:
        check.outcome === 'miss'
          ? 0
          : Math.max(
              0,
              r.hits.reduce((n, v) => n + v, r.profile.bonus),
            ),
    };
  }
  const faces = (a, n, d) =>
    Array.isArray(a) && a.length === n && Array.from(a).every((v) => num(v, d, 1));
  const valid = (r) =>
    shape(r, 'profile', 'ac', 'extra', 'adv', 'dice', 'hits') &&
    weapon(r.profile) &&
    num(r.ac, 104, 1) &&
    num(r.extra, 20, -20) &&
    num(r.adv, 1, -1) &&
    faces(r.dice, r.adv ? 2 : 1, 20) &&
    faces(r.hits, size(r), r.profile.sides);
  function roll(profile, ac, extra, adv, random, manual) {
    const dice = manual ?? Array.from({ length: adv ? 2 : 1 }, () => random(20));
    const r = { profile, ac, extra, adv, dice, hits: [] };
    r.hits = Array.from({ length: size(r) }, () => random(profile.sides));
    if (!valid(r)) throw new Error('Invalid attack');
    return r;
  }
  const absorb = (hp, temp, amount) => ({
    hp: Math.max(0, hp - Math.max(0, amount - temp)),
    temp: Math.max(0, temp - amount),
  });
  const errors = {
    strikeExpired: 'Изменились ход, цель или оружие. Сверьте атаку заново.',
    strikePending: 'Сначала завершите предыдущую атаку.',
    strikeBlocked: 'С этой клетки атака недоступна. Сверьте дальность и линию видимости.',
    strikeMissing: 'Проверьте оружие, цель и здоровье участников.',
    strikeSave: 'Атака не сохранена. Проверьте хранилище и повторите.',
    strikeRollback: 'Не удалось вернуть прежние данные. Сверьте здоровье и откройте копию партии.',
  };
  globalThis.StrikeRules = { command, shape, num, weapon, valid, result, roll, absorb, errors };
})();
