// Only the book holds the unrevealed card. A player sends an intent to roll,
// never a score. Serialize it with the other changes to the same party.
(() => {
  const ids = ['finn', 'tess', 'asya'];
  const names = { finn: 'Финн', tess: 'Тэс', asya: 'Ася' };
  const kinds = ['Встреча', 'Засада', 'Опасность'];
  const skills = [
    '',
    'perception',
    'survival',
    'investigation',
    'insight',
    'stealth',
    'athletics',
    'acrobatics',
    'nature',
    'medicine',
    'persuasion',
    'arcana',
    'animal-handling',
    'deception',
    'intimidation',
    'performance',
    'history',
    'religion',
    'sleight-of-hand',
  ];
  const errors = {
    roadInput: 'Проверьте текст, выбранный навык и числа.',
    roadChanged: 'Встреча изменилась. Проверьте последние действия.',
    roadRolled: 'Бросок уже учтён. Повтор разрешает мастер.',
    roadTime: 'Задержка выходит за пределы календаря.',
  };
  const cal = globalThis.CalendarRules;
  const fields = (v, ...keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const num = (v, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max;
  const text = (v, n) =>
    typeof v === 'string' &&
    v.trim() === v &&
    v.length <= n &&
    ![...v].some((c) => c.charCodeAt(0) < 32);
  const nonempty = (v, n) => text(v, n) && v.length > 0;
  const card = (g) =>
    fields(g, 'kind', 'truth', 'hint', 'dc') &&
    kinds.includes(g.kind) &&
    nonempty(g.truth, 240) &&
    text(g.hint, 320) &&
    num(g.dc, 30) &&
    g.dc > 0;
  const scene = (s) => text(s.place, 64) && nonempty(s.sign, 100) && skills.includes(s.skill);
  const die = (r) =>
    fields(r, 'face', 'bonus') &&
    num(r.face, 20) &&
    r.face > 0 &&
    Number.isInteger(r.bonus) &&
    Math.abs(r.bonus) <= 20;
  const disclosure = (g) => g.kind + ' · ' + g.truth;
  const fresh = () => ({ seq: 0, live: null, guide: null, log: [] });
  const current = (d) => d.road ?? fresh();
  function validRow(row, max, live) {
    if (
      !fields(
        row,
        'id',
        'at',
        'place',
        'sign',
        'skill',
        'answers',
        'reveal',
        ...(live ? ['screen'] : ['ended', 'minutes', 'outcome']),
      ) ||
      !num(row.id, max) ||
      !row.id ||
      !cal.minute(row.at) ||
      !scene(row) ||
      !text(row.reveal, 260) ||
      !(live
        ? typeof row.screen === 'boolean'
        : cal.minute(row.ended) && num(row.minutes, 1440) && nonempty(row.outcome, 240)) ||
      !fields(row.answers, ...ids)
    )
      return false;
    return ids.every((k) => {
      const a = row.answers[k];
      return (
        fields(a, 'rev', 'action', 'roll') &&
        num(a.rev, max) &&
        a.rev >= row.id &&
        text(a.action, 120) &&
        (a.roll === null || (!!row.skill && die(a.roll)))
      );
    });
  }
  function valid(s) {
    if (
      !fields(s, 'seq', 'live', 'guide', 'log') ||
      !num(s.seq) ||
      !s.seq ||
      !Array.isArray(s.log) ||
      s.log.length > 12 ||
      (!s.live && !s.log.length) ||
      (s.live !== null && !validRow(s.live, s.seq, true)) ||
      (s.guide !== null &&
        (!s.live || !card(s.guide) || (s.live.reveal && s.live.reveal !== disclosure(s.guide))))
    )
      return false;
    let max = s.live ? s.live.id - 2 : s.seq - 1;
    return s.log.every((row) => {
      if (!validRow(row, max, false)) return false;
      max = row.id - 2;
      return true;
    });
  }
  function command(c, host = false) {
    if (c?.type !== 'road' || !num(c.rev)) return false;
    const shape = (...keys) => fields(c, 'type', 'op', 'rev', ...keys);
    switch (c.op) {
      case 'act':
      case 'roll':
        return (
          shape('id', 'hero', ...(c.op === 'roll' ? [] : ['action'])) &&
          num(c.id, c.rev) &&
          c.id > 0 &&
          ids.includes(c.hero) &&
          (c.op === 'roll' || text(c.action, 120))
        );
      case 'start':
        return (
          host &&
          shape('scene', 'guide') &&
          fields(c.scene, 'place', 'sign', 'skill') &&
          scene(c.scene) &&
          (c.guide === null || card(c.guide))
        );
      case 'screen':
      case 'reveal':
        return host && shape();
      case 'reset':
        return host && shape('hero') && ids.includes(c.hero);
      case 'finish':
        return (
          host &&
          shape('clock', 'quests', 'outcome', 'minutes') &&
          nonempty(c.outcome, 240) &&
          num(c.minutes, 1440) &&
          num(c.clock) &&
          num(c.quests)
        );
      default:
        return false;
    }
  }
  function change(d, by, c, roll, local = false) {
    const host = by === 'dm' || local;
    const invalid = { error: 'roadInput' },
      stale = { error: 'roadChanged' };
    if (!(by === 'dm' || ids.includes(by)) || !command(c, host)) return invalid;
    const s = structuredClone(current(d)),
      p = s.live,
      now = cal.clock(d).now;
    const actor = c.op === 'act' || c.op === 'roll';
    if (!actor && s.seq !== c.rev) return stale;
    if (c.op !== 'start' && !p) return stale;
    s.seq++;
    let next = d;
    if (c.op === 'start') {
      if (p) return stale;
      if (local && c.guide !== null) return invalid;
      s.guide = structuredClone(c.guide);
      s.live = {
        ...c.scene,
        id: s.seq,
        at: now,
        screen: false,
        reveal: '',
        answers: Object.fromEntries(ids.map((k) => [k, { rev: s.seq, action: '', roll: null }])),
      };
    } else if (actor) {
      const a = p.answers[c.hero];
      if ((by !== 'dm' && by !== c.hero) || p.id !== c.id || c.rev !== a.rev) return stale;
      if (c.op === 'roll') {
        if (!p.skill || !roll) return invalid;
        if (a.roll) return { error: 'roadRolled' };
        a.roll = roll(c.hero, p.skill);
      } else {
        if (c.action === a.action) return stale;
        a.action = c.action;
      }
      a.rev = s.seq;
    } else if (c.op === 'reset') {
      const a = p.answers[c.hero];
      if (!a.roll || (local && by !== c.hero)) return stale;
      a.roll = null;
      a.rev = s.seq;
    } else if (c.op === 'screen') {
      if (local) return invalid;
      p.screen = !p.screen;
    } else if (c.op === 'reveal') {
      if (!s.guide || p.reveal) return stale;
      p.reveal = disclosure(s.guide);
    } else {
      if (c.clock !== cal.clock(d).seq || c.quests !== d.seq) return stale;
      const ended = now + c.minutes;
      if (!cal.minute(ended)) return { error: 'roadTime' };
      if (c.minutes) {
        const result = cal.change(d, 'dm', {
          type: 'calendar',
          op: 'set',
          at: ended,
          rev: c.clock,
        });
        if (result.error) return result;
        next = result.next;
      }
      delete p.screen;
      s.log = [{ ...p, ended, minutes: c.minutes, outcome: c.outcome }, ...s.log.slice(0, 11)];
      s.guide = null;
      s.live = null;
    }
    return valid(s) ? { next: { ...next, road: s } } : invalid;
  }
  const visible = (d) => (d?.road?.guide ? { ...d, road: { ...d.road, guide: null } } : d);
  function project(d, kind) {
    const v = d?.road?.live;
    return kind === 'map' && v?.screen && nonempty(v.sign, 100) ? v.sign : null;
  }
  globalThis.RoadRules = {
    ids,
    names,
    kinds,
    skills,
    errors,
    valid,
    command,
    change,
    current,
    visible,
    project,
    disclosure,
  };
})();
