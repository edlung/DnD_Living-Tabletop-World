// @ts-check
// All three windows load the same guards directly from disk.
/** @typedef {{type:'display-status',active:boolean}} DisplayStatus */
/** @typedef {{hero:string, hp:number}} HeroRecord */
/** @typedef {{x:number,y:number,name:string,portrait:string}} Piece */
/** @typedef {{kind:'idle'} | {kind:'map',title:string} |
 * {kind:'place'|'portrait'|'illustration',title:string,art:string} |
 * {kind:'event',title:string,art:string,text:string} | {kind:'interlude',title:string,art:string} |
 * {kind:'battle',title:string,art:string,round:number,turn:number,pieces:Piece[]}} PublicFrame */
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
        fields(f, 'kind title art pieces round turn') &&
        ['harbor', 'forge', 'lighthouse'].includes(f.art) &&
        Array.isArray(f.pieces) &&
        f.pieces.length > 0 &&
        f.pieces.length <= 10 &&
        Array.from(f.pieces).every(piece) &&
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
  Object.assign(window, { TableData: { frame, hero, health, status, interludes } });
})();
