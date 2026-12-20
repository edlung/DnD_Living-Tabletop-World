// Shared by the book, player and TV. Draw only the confirmed marks in a frame.
(() => {
  const R = window.SightRules;
  const cell = (i) => 'АБВГДЕЖЗИК'[i % 10] + (Math.floor(i / 10) + 1);
  const levels = ['Без укрытия', 'Половина · +2', 'Три четверти · +5', 'Полное укрытие', 'Стена'];
  const marks = ['', '+2', '+5', '×', '▤'];
  const ranges = {
    melee: 'Ближний бой · 5 фт',
    reach: 'Длинное оружие · 10 фт',
    throw: 'Удар 5 · Бросок 20/60 фт',
    short: 'Дальний бой · 15/30 фт',
    sling: 'Дальний бой · 30/120 фт',
    bow: 'Лук · 80/320 фт',
  };
  const location = (r) => (r.at < 0 ? '' : ' · ' + cell(r.at));
  const cover = (r) => levels[r.level] + location(r);
  const fog = (r) => !!r.sight && R.distance(r.a, r.b) > r.sight;
  const blocked = (r) => r.level >= 3 || fog(r);
  const span = (r) => cell(r.a) + ' → ' + cell(r.b) + ' · ' + R.distance(r.a, r.b) + ' фт';
  function line(r) {
    return [
      span(r),
      r.level >= 3 ? 'Обзор закрыт' : fog(r) ? 'Вне видимости' : 'Цель видна',
      cover(r),
      r.sight ? 'Видимость ' + r.sight + ' фт' : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function history(path) {
    const p = R.plan(path.ray, path.kind, path.manual);
    return (
      span(path.ray) +
      ' · ' +
      cover(path.ray) +
      (p.far ? ' · Дальняя дистанция' : '') +
      (p.wind ? ' · Погода' : '') +
      (p.close ? ' · Враг рядом' : '')
    );
  }
  function layer(frame, r) {
    const cells = frame?.sight?.cells ?? R.blank;
    const tags = [...cells]
      .map((k, i) =>
        k === '0'
          ? ''
          : `<i class="sg-mark sg-m${k}${frame.pieces.some((p) => R.index(p) === i) ? ' taken' : ''}" style="left:${(i % 10) * 10}%;top:${Math.floor(i / 10) * 12.5}%"><b>${marks[k]}</b></i>`,
      )
      .join('');
    if (!r && !tags) return '';
    const xy = (i) => [10 * (i % 10) + 5, 10 * Math.floor(i / 10) + 5].join(' ');
    const stroke = r
      ? `<svg viewBox="0 0 100 80" preserveAspectRatio="none" class="sg-ray" data-blocked="${blocked(r)}">
       <path d="M ${xy(r.a)} L ${xy(r.b)}"/><path d="M ${xy(r.a)} L ${xy(r.b)}"/>
       ${[r.a, r.b].map((i) => `<circle cx="${10 * (i % 10) + 5}" cy="${10 * Math.floor(i / 10) + 5}" r="4.8"/>`).join('')}</svg>`
      : '';
    return `<div class="sg-layer" aria-hidden="true">${stroke}${tags}</div>`;
  }
  const ray = (f, weather) => (f.sight?.ray ? R.trace(f, ...f.sight.ray, weather) : null);
  function caption(f, r) {
    const [from, to] = f.sight.ray;
    return `№${from + 1} → №${to + 1} · ${R.distance(r.a, r.b)} фт · ${fog(r) ? 'Вне видимости' : r.level >= 3 ? 'Обзор закрыт' : r.level ? 'Укрытие +' + R.bonus(r.level) : 'Без укрытия'}`;
  }
  function refresh(host, f, weather) {
    if (!f?.sight?.ray || !host) return;
    const label = host.querySelector('[data-sight-caption]');
    const r = ray(f, weather);
    const text = caption(f, r);
    if (label && text !== label.textContent) label.textContent = text;
    const phone = host.parentElement?.querySelector('[data-sight-peek] small');
    if (phone && phone.textContent !== text) phone.textContent = text;
    const svg = host.querySelector('.sg-ray');
    if (svg && svg.dataset.blocked !== String(blocked(r))) svg.dataset.blocked = String(blocked(r));
  }
  window.SightView = {
    levels,
    ranges,
    marks,
    cell,
    span,
    line,
    blocked,
    cover,
    history,
    layer,
    ray,
    caption,
    refresh,
  };
})();
