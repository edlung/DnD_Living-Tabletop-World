// @ts-check
// All three windows load the same guards directly from disk.
/** @typedef {{type:'display-status',active:boolean}} DisplayStatus */
/** @typedef {{hero:string, hp:number}} HeroRecord */
/** @typedef {{x:number,y:number,name:string,portrait:string}} Piece */
/** @typedef {{kind:'idle'} | {kind:'map',title:string} |
 * {kind:'place'|'portrait'|'illustration',title:string,art:string} |
 * {kind:'event',title:string,art:string,text:string} | {kind:'interlude',title:string,art:string} |
 * {kind:'battle',title:string,art:string,round:number,turn:number,pieces:Piece[],grip?:{by:number[],down:boolean[]},ground?:string,footsteps?:number[],zone?:string,spans?:number[],sight?:{cells:string,ray:number[]|null}}} PublicFrame */
(() => {
  const places = [
    'harbor',
    'ship',
    'orchard',
    'library',
    'market',
    'forge',
    'observatory',
    'bells',
    'winter',
    'lighthouse',
  ];
  const interludes = [
    {
      id: 'victory',
      title: 'Победа',
      image: 'event-dawn',
      line: 'Что удалось благодаря каждому из вас?',
    },
    {
      id: 'rest',
      title: 'Время отдыха',
      image: 'place-orchard',
      line: 'Передохните. Пусть чай немного остынет.',
    },
    {
      id: 'travel',
      title: 'Снова в путь',
      image: 'place-ship',
      line: 'Какой след оставит корабль в небе?',
    },
    {
      id: 'evening',
      title: 'До следующей встречи',
      image: 'place-harbor',
      line: 'Что из сегодняшнего вечера вы возьмёте с собой?',
    },
  ];
  const portraits = [
    'runa',
    'spool',
    'pom',
    'saffra',
    'vey',
    'ilyr',
    'omb',
    'kanto',
    'severin',
    'automaton',
    'dock-keeper-a',
    'dock-keeper-b',
    'repeat-guardian',
    'asya',
    'finn',
    'tess',
    'mika',
  ];
  /** @param {unknown} v @returns {v is Record<string,unknown>} */
  function record(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }
  /** @param {Record<string,unknown>} v @param {string} names */
  function fields(v, names) {
    const keys = names.split(' ');
    return keys.length === Object.keys(v).length && keys.every((k) => Object.hasOwn(v, k));
  }
  /** @param {unknown} n @param {number} max @returns {n is number} */
  function health(n, max) {
    return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max;
  }
  /** @param {unknown} entry @param {Record<string, {hp:number}>} heroes @returns {entry is HeroRecord} */
  function hero(entry, heroes) {
    return (
      record(entry) &&
      fields(entry, 'hero hp') &&
      typeof entry.hero === 'string' &&
      Object.hasOwn(heroes, entry.hero) &&
      health(entry.hp, heroes[entry.hero].hp)
    );
  }
  /** @param {unknown} p @returns {p is DisplayStatus} */
  function status(p) {
    return (
      record(p) &&
      fields(p, 'type active') &&
      p.type === 'display-status' &&
      typeof p.active === 'boolean'
    );
  }
  /** @param {unknown} s @returns {s is string} */
  function short(s, max = 100) {
    return typeof s === 'string' && s.length > 0 && s.length <= max;
  }
  /** @param {unknown} p @returns {p is Piece} */
  function piece(p) {
    return (
      record(p) &&
      fields(p, 'name portrait x y') &&
      short(p.name) &&
      short(p.portrait) &&
      portraits.includes(p.portrait) &&
      health(p.x, 9) &&
      health(p.y, 7)
    );
  }
  /** @param {unknown} v @param {Piece[]} pieces @param {unknown} ground */
  function terrain(v, pieces, ground) {
    if (!record(v) || !fields(v, 'cells ray')) return false;
    const { cells, ray } = v;
    return (
      typeof cells === 'string' &&
      /^[0-4]{80}$/.test(cells) &&
      !pieces.some((p) => cells[p.y * 10 + p.x] === '4') &&
      !(typeof ground === 'string' && [...ground].some((k, i) => k === '1' && cells[i] === '4')) &&
      (ray === null ||
        (Array.isArray(ray) &&
          ray.length === 2 &&
          ray[0] !== ray[1] &&
          Array.from(ray).every((i) => health(i, pieces.length - 1))))
    );
  }
  /** @param {unknown} v @param {Piece[]} pieces */
  function steps(v, pieces) {
    if (!Array.isArray(v) || v.length < 2 || v.length > 80 || new Set(v).size !== v.length)
      return false;
    return (
      Array.from(v).every(
        (n, i) =>
          health(n, 79) &&
          (!i ||
            Math.max(
              Math.abs((n % 10) - (v[i - 1] % 10)),
              Math.abs(Math.floor(n / 10) - Math.floor(v[i - 1] / 10)),
            ) === 1),
      ) && pieces.some((p) => p.y * 10 + p.x === v.at(-1))
    );
  }
  // Only public figure links and posture may accompany a battle.
  /** @param {unknown} g @param {Piece[]} pieces */
  function grip(g, pieces) {
    if (!record(g) || !fields(g, 'by down') || !Array.isArray(g.by) || !Array.isArray(g.down))
      return false;
    const { by, down } = g;
    return (
      [4, 5].includes(pieces.length) &&
      by.length === pieces.length &&
      down.length === pieces.length &&
      Array.from(down).every((v) => typeof v === 'boolean') &&
      Array.from(by).every((source, i) => {
        if (source === -1) return true;
        if (!health(source, pieces.length - 1) || source < 3 === i < 3) return false;
        const a = pieces[source],
          b = pieces[i];
        return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;
      }) &&
      (by.some((n) => n >= 0) || down.some(Boolean))
    );
  }
  /** @param {unknown} f @returns {f is PublicFrame} */
  function frame(f) {
    if (!record(f)) return false;
    if (f.kind === 'idle') return fields(f, 'kind');
    if (!short(f.title)) return false;
    if (f.kind === 'map') return fields(f, 'kind title');
    if (!short(f.art)) return false;
    if (f.kind === 'interlude')
      return (
        fields(f, 'kind title art') && interludes.some((c) => c.id === f.art && c.title === f.title)
      );
    if (f.kind === 'event')
      return (
        fields(f, 'kind title art text') &&
        (places.includes(f.art) || f.art === 'moment') &&
        short(f.text, 4000)
      );
    if (f.kind === 'battle') {
      return (
        fields(
          f,
          'kind title art pieces round turn' +
            ['sight', 'ground', 'footsteps', 'grip', 'zone', 'spans']
              .filter((k) => Object.hasOwn(f, k))
              .map((k) => ' ' + k)
              .join(''),
        ) &&
        ['harbor', 'forge', 'lighthouse'].includes(f.art) &&
        Array.isArray(f.pieces) &&
        f.pieces.length > 0 &&
        f.pieces.length <= 10 &&
        Array.from(f.pieces).every(piece) &&
        (!Object.hasOwn(f, 'grip') || grip(f.grip, f.pieces)) &&
        (!Object.hasOwn(f, 'ground') ||
          (typeof f.ground === 'string' && /^[01]{80}$/.test(f.ground))) &&
        (!Object.hasOwn(f, 'spans') ||
          (Array.isArray(f.spans) &&
            f.spans.length === f.pieces.length &&
            Array.from(f.spans).every((n) => health(n, 600)))) &&
        (!Object.hasOwn(f, 'zone') || (typeof f.zone === 'string' && /^[01]{80}$/.test(f.zone))) &&
        (!Object.hasOwn(f, 'footsteps') || steps(f.footsteps, f.pieces)) &&
        (!Object.hasOwn(f, 'sight') || terrain(f.sight, f.pieces, f.ground)) &&
        health(f.turn, f.pieces.length - 1) &&
        health(f.round, Number.MAX_SAFE_INTEGER) &&
        f.round > 0
      );
    }
    if (!fields(f, 'kind title art')) return false;
    if (f.kind === 'place') return places.includes(f.art);
    if (f.kind === 'portrait') return portraits.includes(f.art);
    return (
      f.kind === 'illustration' &&
      ['notebook', 'seed', 'mirror', 'bridge', 'tuning', 'dawn'].includes(f.art)
    );
  }
  /** @param {Exclude<PublicFrame, {kind:"idle"}>} f */
  function asset(f) {
    if (f.kind === 'map') return 'art/archipelago.webp';
    const images = {
      interlude: interludes.find((c) => c.id === f.art)?.image,
      battle: 'map-' + f.art,
      portrait: 'portrait-' + f.art,
      place: 'place-' + f.art,
      illustration: 'event-' + f.art,
      event: f.art === 'moment' ? 'moment' : 'place-' + f.art,
    };
    return 'art/' + images[f.kind] + '.webp';
  }
  Object.assign(globalThis, { TableData: { asset, frame, hero, health, status, interludes } });
})();
