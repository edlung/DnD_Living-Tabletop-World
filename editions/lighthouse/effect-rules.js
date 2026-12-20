// The book and LAN relay accept only the source modifiers, never a derived sheet.
// Up to four pieces, +5 ability and +3 mastery keep attack rolls within ±20.
(() => {
  const bounds = { str: 4, dex: 4, con: 4, int: 4, wis: 4, cha: 4, ac: 6, attack: 3, damage: 3 };
  const dice = ['d4', 'd6', 'd8', '2d6'];
  function valid(effect) {
    if (!effect || Array.isArray(effect) || typeof effect !== 'object') return false;
    if (Object.hasOwn(effect, 'weapon') || Object.hasOwn(effect, 'ability')) {
      if (!dice.includes(effect.weapon) || !['str', 'dex'].includes(effect.ability)) return false;
    }
    return Object.entries(effect).every(
      ([k, v]) =>
        (k === 'range' &&
          !!effect.weapon &&
          typeof v === 'string' &&
          Object.hasOwn(globalThis.SightRules.band, v)) ||
        k === 'weapon' ||
        k === 'ability' ||
        (Object.hasOwn(bounds, k) && Number.isInteger(v) && v !== 0 && Math.abs(v) <= bounds[k]),
    );
  }
  const hand = (s) => s === 'weapon' || s === 'hand';
  const fits = (p, s) => (p.base || p.effect?.weapon ? hand(s) : !p.effect || p.slot === s);
  const accepts = (p, e) => !e.weapon || (!p.base && hand(p.slot));
  const same = (a = {}, b = {}) =>
    Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);
  globalThis.EffectRules = { bounds, dice, valid, hand, fits, accepts, same };
})();
