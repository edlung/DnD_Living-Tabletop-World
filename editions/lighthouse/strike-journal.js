// Book only. The participant names, defense, HP and weapon behind an attack
// must never become part of the frame or session storage copied to a child.
(() => {
  const { shape, num, valid: check, result } = window.StrikeRules;
  const fights = window.Lighthouse.fights;
  const key = window.TableSlots.scope('ltw:offline:strikes:1');
  const store = window.EncounterHealth.store;
  const hero = (a) => Object.hasOwn(window.LighthouseHeroes, a.id);
  const names = (r) => {
    const actors = fights[r.fight].actors;
    return { source: actors[r.turn], target: actors[r.target] };
  };
  function validRow(row) {
    if (
      !shape(
        row,
        'n',
        'fight',
        'round',
        'turn',
        'target',
        'weapon',
        'name',
        'roll',
        'hp',
        'temp',
        'version',
        ...(row && Object.hasOwn(row, 'charmAC') ? ['charmAC'] : []),
        'player',
        'shared',
        'status',
        ...(row && Object.hasOwn(row, 'prepared') ? ['prepared'] : []),
        ...(row && Object.hasOwn(row, 'exit') ? ['exit'] : []),
        ...(row && Object.hasOwn(row, 'path') ? ['path'] : []),
      ) ||
      !num(row.n, Number.MAX_SAFE_INTEGER, 1) ||
      typeof row.fight !== 'string' ||
      !Object.hasOwn(fights, row.fight) ||
      !num(row.turn, 4) ||
      !num(row.target, 4) ||
      !num(row.round, Number.MAX_SAFE_INTEGER, 1) ||
      !num(row.weapon, Number.MAX_SAFE_INTEGER) ||
      typeof row.name !== 'string' ||
      !row.name.trim() ||
      row.name.length > 128 ||
      typeof row.shared !== 'boolean' ||
      typeof row.player !== 'boolean' ||
      !check(row.roll) ||
      (Object.hasOwn(row, 'path') && !window.SightRules.valid(row.path, row.roll)) ||
      (Object.hasOwn(row, 'prepared') && (row.prepared !== true || !row.path || row.exit)) ||
      (Object.hasOwn(row, 'exit') && !window.ReachRules.valid(row)) ||
      !num(row.hp, 999, 1) ||
      !num(row.temp, 999) ||
      !num(row.version, Number.MAX_SAFE_INTEGER)
    )
      return false;
    const { source, target } = names(row);
    if (
      (Object.hasOwn(row, 'charmAC') && (row.target < 3 || ![-2, 2].includes(row.charmAC))) ||
      !source ||
      !target ||
      hero(source) === hero(target) ||
      hero(source) !== !!row.weapon ||
      (row.player && (!hero(source) || !row.shared)) ||
      (!hero(target) &&
        (row.version ||
          row.temp ||
          row.hp > target.hp ||
          target.ac +
            (row.charmAC ?? 0) +
            (row.path ? window.SightRules.bonus(row.path.ray.level) : 0) !==
            row.roll.ac))
    )
      return false;
    return result(row.roll).damage > 0
      ? ['waiting', 'done', 'cancel'].includes(row.status)
      : row.status === 'done';
  }
  const valid = (log) =>
    Array.isArray(log) &&
    log.length > 0 &&
    log.length <= 20 &&
    log.every(
      (r, i) => validRow(r) && (!i || (r.status !== 'waiting' && r.n === log[i - 1].n - 1)),
    );
  // An unfinished interruption belongs to the moving figure's turn.
  // Never accept a saved reaction rebound to a different square or participant.
  function restored(log, base, extras) {
    if (!valid(log)) return false;
    const row = log[0];
    if (!base || (!row.exit && !row.prepared) || row.status !== 'waiting') return true;
    if (row.prepared) {
      const f = base.battles[row.fight],
        d = extras?.actions?.[row.fight];
      if (
        !f ||
        f.round !== row.round ||
        f.turn === row.turn ||
        window.SightRules.index(f.pieces[row.turn]) !== row.path.ray.a ||
        window.SightRules.index(f.pieces[row.target]) !== row.path.ray.b
      )
        return false;
      const period = d?.starts?.find?.((s) => s?.round === row.round && s?.turn === f.turn)
        ?.since?.[row.turn];
      const uses = d?.usage?.find?.((r) => r?.who === row.turn && r?.round === period)?.uses;
      const hold = uses?.find?.((u) => u?.key === 'ready')?.detail;
      return (
        hold?.status === 'done' &&
        hold.target === row.target &&
        hold.weapon === row.weapon &&
        uses.some((u) => u?.key === 'release')
      );
    }
    const f = base.battles[row.fight];
    const i = window.SightRules.index;
    if (
      !f ||
      f.turn !== row.target ||
      f.round !== row.round ||
      i(f.pieces[row.target]) !== row.exit.at ||
      i(f.pieces[row.turn]) !== row.path.ray.a
    )
      return false;
    if (
      row.exit.at !== row.path.ray.b &&
      !f.pieces.some((p, n) => n < 3 === row.target < 3 && i(p) === row.path.ray.b)
    )
      return false;
    const ledger = extras?.actions?.[row.fight];
    const start = ledger?.starts?.find?.((s) => s?.round === row.round && s?.turn === row.target);
    return (
      !!start &&
      !!ledger?.usage?.some?.(
        (u) =>
          u?.who === row.turn &&
          u?.round === start.since?.[row.turn] &&
          u?.uses?.some?.((a) => a?.key === 'opportunity'),
      )
    );
  }
  const entry = (data) => [store, key, data];
  function snapshot() {
    const raw = store.getItem(key);
    if (raw === null) return null;
    const log = JSON.parse(raw);
    if (!valid(log)) throw new Error('Invalid fight log');
    return log;
  }
  function read() {
    try {
      return snapshot() ?? [];
    } catch {
      return null;
    }
  }
  function line(r) {
    const { source, target } = names(r);
    const { outcome, total, damage } = result(r.roll);
    const verdict = { miss: 'Промах', hit: 'Попадание', critical: 'Критическое попадание' }[
      outcome
    ];
    return (
      (r.prepared ? 'Подготовленная атака · ' : '') +
      (r.path?.effects?.help ? 'Помощь · ' : '') +
      (r.path?.effects?.dodge ? 'Уклонение · ' : '') +
      (r.path?.effects?.held ? 'В захвате · ' : '') +
      (r.path?.effects?.down ? 'Цель лежит · ' : '') +
      (r.path?.effects?.crawl ? 'Атакующий лежит · ' : '') +
      (r.exit
        ? 'Провоцированная атака · ' +
          window.SightView.cell(r.path.ray.b) +
          ' → ' +
          window.SightView.cell(r.exit.to) +
          ' · '
        : '') +
      'Раунд ' +
      r.round +
      ' · ' +
      source.name +
      ' → ' +
      target.name +
      ' · ' +
      r.name +
      (r.path ? ' · ' + window.SightView.history(r.path) : '') +
      ' · ' +
      total +
      ' против ' +
      r.roll.ac +
      ' · ' +
      verdict +
      (outcome === 'miss' ? '' : ' · Урон ' + damage) +
      (r.status === 'cancel'
        ? ' · Отменено'
        : r.status === 'waiting'
          ? ' · Ждёт подтверждения'
          : '')
    );
  }
  const extension = {
    key: 'strikes',
    version: (log) =>
      Array.isArray(log) && log.some((r) => r?.charmAC)
        ? 34
        : Array.isArray(log) &&
            log.some(
              (r) => r?.path?.effects?.crawl || r?.path?.effects?.held || r?.path?.effects?.down,
            )
          ? 31
          : Array.isArray(log) && log.some((r) => r?.prepared || r?.path?.effects)
            ? 30
            : Array.isArray(log) && log.some((r) => r?.exit)
              ? 29
              : Array.isArray(log) && log.some((r) => r?.path)
                ? 26
                : 25,
    entry,
    valid: restored,
    snapshot,
    describe: (log) => 'Атаки · ' + log.length + ' · ' + line(log[0]),
  };
  function restart(id) {
    const log = read();
    if (!log) throw new Error('Invalid fight log');
    if (log[0]?.fight !== id || log[0].status !== 'waiting') return [];
    return [entry([{ ...log[0], status: 'cancel' }, ...log.slice(1)])];
  }
  window.StrikeJournal = { names, hero, read, line, extension, restart };
})();
