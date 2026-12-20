// Table agreements. No route, battle, die result or hero data is rewritten.
(() => {
  const sky = {
    clear: 'Ясно',
    cloud: 'Облачно',
    rain: 'Дождь',
    fog: 'Туман',
    storm: 'Гроза',
    snow: 'Снег',
    heat: 'Жара',
  };
  const wind = { calm: 'Штиль', light: 'Лёгкий ветер', strong: 'Сильный ветер', squall: 'Шквал' };
  const ground = {
    dry: 'Сухо',
    wet: 'Мокрый настил',
    mud: 'Грязь',
    ice: 'Лёд',
    drift: 'Сугробы',
    water: 'Мелководье',
    rock: 'Камни',
  };
  const pace = {
    100: 'Без задержки',
    125: 'Дольше на 25%',
    150: 'Дольше на 50%',
    200: 'Вдвое дольше',
    0: 'Путь закрыт',
  };
  const views = [0, 5, 10, 15, 20, 30, 40, 60, 90, 120];
  const defaults = {
    sky: 'clear',
    wind: 'light',
    ground: 'dry',
    pace: 100,
    step: 5,
    sight: 0,
    aim: false,
    note: '',
    screen: false,
  };
  const presets = {
    clear: {},
    cloud: {},
    rain: { ground: 'wet', pace: 125, sight: 60 },
    fog: { wind: 'calm', pace: 150, sight: 15 },
    storm: { wind: 'squall', ground: 'wet', pace: 200, sight: 30, step: 10, aim: true },
    snow: { wind: 'strong', ground: 'drift', pace: 200, sight: 30, step: 10 },
    heat: { wind: 'calm', pace: 125 },
  };
  const preset = (k) => ({ ...defaults, sky: k, ...presets[k] });
  const errors = {
    weatherInput: 'Проверьте условия и длину описания.',
    weatherStale: 'Время или условия изменились. Сверьте свежие данные.',
    weatherSame: 'Такие условия уже действуют.',
    weatherRoute: 'Сверьте длительность пути и время прибытия.',
  };
  const fields = (v, ...keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const num = (n) => Number.isSafeInteger(n) && n >= 0;
  const key = (v, list) => typeof v === 'string' && Object.hasOwn(list, v);
  const keys = ['sky', 'wind', 'ground', 'pace', 'step', 'sight', 'aim'];
  const publicFields = (v) =>
    key(v.sky, sky) &&
    key(v.wind, wind) &&
    key(v.ground, ground) &&
    num(v.pace) &&
    Object.hasOwn(pace, v.pace) &&
    [5, 10].includes(v.step) &&
    views.includes(v.sight) &&
    typeof v.aim === 'boolean';
  const validScreen = (v) => fields(v, ...keys) && publicFields(v);
  const value = (v) =>
    fields(v, ...keys, 'note', 'screen') &&
    publicFields(v) &&
    typeof v.screen === 'boolean' &&
    typeof v.note === 'string' &&
    v.note.length <= 240 &&
    v.note === v.note.trim() &&
    !/[\r\n\t]/.test(v.note);
  const valid = (d) =>
    fields(d, 'seq', 'rows') &&
    num(d.seq) &&
    d.seq > 0 &&
    Array.isArray(d.rows) &&
    d.rows.length === Math.min(d.seq, 12) &&
    d.rows.every(
      (v) => fields(v, 'at', 'value') && globalThis.CalendarRules.minute(v.at) && value(v.value),
    );
  const current = (d) => d?.weather?.rows[0]?.value;
  function project(d, kind) {
    const v = current(d);
    if (!v?.screen || !['map', 'battle'].includes(kind)) return null;
    return Object.fromEntries(keys.map((k) => [k, v[k]]));
  }
  function command(c) {
    if (c?.type !== 'weather' || !num(c.rev) || !num(c.tick)) return false;
    const shape = (...names) => fields(c, 'type', 'op', 'rev', 'tick', ...names);
    if (c.op === 'set') return shape('value') && value(c.value);
    return (
      c.op === 'travel' &&
      shape('minutes', 'clock', 'quests') &&
      num(c.clock) &&
      num(c.quests) &&
      num(c.minutes) &&
      c.minutes > 0 &&
      c.minutes <= 10080
    );
  }
  function duration(v, n) {
    return v?.pace && num(n) && n > 0 && n <= 10080 ? Math.ceil((n * v.pace) / 100) : null;
  }
  function change(d, c, local = false) {
    if (!command(c)) return { error: 'weatherInput' };
    const calendar = globalThis.CalendarRules,
      clock = calendar.clock(d);
    if ((d.weather?.seq ?? 0) !== c.rev || clock.tick !== c.tick) return { error: 'weatherStale' };
    const old = current(d);
    if (c.op === 'travel') {
      if (clock.seq !== c.clock || d.seq !== c.quests) return { error: 'weatherStale' };
      const actual = duration(old, c.minutes);
      if (!actual || !calendar.minute(clock.now + actual)) return { error: 'weatherRoute' };
      return calendar.change(d, 'dm', {
        type: 'calendar',
        op: 'set',
        rev: clock.seq,
        at: clock.now + actual,
      });
    }
    if (local && c.value.screen) return { error: 'weatherInput' };
    if (
      old &&
      Object.keys(old).every((k) => old[k] === c.value[k]) &&
      d.weather.rows[0].at === clock.now
    )
      return { error: 'weatherSame' };
    const row = { at: clock.now, value: { ...c.value } };
    const weather = { seq: c.rev + 1, rows: [row, ...(d.weather?.rows ?? []).slice(0, 11)] };
    return valid(weather) ? { next: { ...d, weather } } : { error: 'weatherInput' };
  }
  const visibility = (v) =>
    v.sight ? 'Видимость ' + v.sight + ' фт' : 'Без ограничения видимости';
  const title = (v) => [sky[v.sky], wind[v.wind], ground[v.ground]].join(' · ');
  const travel = (v) => (v.pace === 0 ? pace[0] : 'Путь · ' + pace[v.pace].toLowerCase());
  const combat = (v) =>
    [visibility(v), v.step + ' фт за клетку', v.aim ? 'Стрельба с помехой' : '']
      .filter(Boolean)
      .join(' · ');
  const summary = (v, kind) => [title(v), kind === 'map' ? travel(v) : combat(v)].join(' · ');
  globalThis.WeatherRules = {
    sky,
    wind,
    ground,
    pace,
    views,
    preset,
    valid,
    current,
    project,
    validScreen,
    command,
    change,
    duration,
    visibility,
    title,
    travel,
    combat,
    summary,
    errors,
  };
})();
