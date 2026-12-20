(() => {
  const R = window.SightRules,
    V = window.SightView;
  const solo = `<div class="strike-pair"><label>Расстояние, фт<input type="number" name="distance" min="1" max="999" inputmode="numeric" placeholder="Не указано"></label>
 <label>Укрытие<select name="cover">${V.levels
   .slice(0, 4)
   .map((s, i) => `<option value="${i}">${s}</option>`)
   .join('')}</select></label></div>`;
  function decision(f, arms, targets, weapon, target, manual) {
    const w = arms.find((a) => a.id === weapon),
      aim = targets?.find((t) => t.index === target);
    const range = w.kind;
    if (aim) return R.plan(aim.ray, range, manual, aim.effects);
    const ft = Number(f.elements.namedItem('distance').value);
    const level = Number(f.elements.namedItem('cover').value);
    return R.assess(ft, { level, near: ft > 0 && ft <= 5 }, range, manual);
  }
  function reason(p, level) {
    const reasons = [];
    if (level >= 3) reasons.push('Линия перекрыта');
    if (p.fog) reasons.push('Вне видимости');
    if (p.ft > p.maximum)
      reasons.push('Вне дальности · Подойдите на ' + (p.ft - p.maximum) + '\u00a0фт');
    if (p.blocked) return reasons.join(' · ');
    if (p.far) reasons.push('Дальняя дистанция');
    if (p.close) reasons.push('Противник в 5 фт');
    if (p.wind) reasons.push('Погода мешает стрельбе');
    if (p.effects?.help) reasons.push('Помощь союзника');
    if (p.effects?.dodge) reasons.push('Уклонение цели');
    if (p.effects?.down) reasons.push('Цель лежит');
    if (p.effects?.crawl) reasons.push('Атакующий лежит');
    if (p.effects?.held) reasons.push('Атака из захвата по другой цели');
    if (reasons.length)
      reasons.push(
        p.cancelled || p.adv === 0
          ? 'Помеха и преимущество погашены'
          : p.adv === 1
            ? 'Преимущество'
            : 'Помеха',
      );
    return reasons.join(' · ');
  }
  function status(f, arms, targets, values) {
    const { plan: p, weapon, target, adv } = values;
    const w = arms.find((a) => a.id === weapon);
    const aim = targets?.find((t) => t.index === target);
    const r = aim?.ray;
    const level = r?.level ?? Number(f.elements.namedItem('cover')?.value);
    const out = f.querySelector('[data-sight-check]');
    const header = r ? V.span(r) : 'Дальность оружия';
    const check = reason(p, level);
    const alternatives = p.blocked && r ? arms.filter((a) => !R.plan(r, a.kind, adv).blocked) : [];
    const bonus =
      p.bonus && aim?.ac
        ? ' · Защита ' + aim.ac + ' + ' + p.bonus + ' = ' + (aim.ac + p.bonus)
        : '';
    out.dataset.state = p.blocked ? 'blocked' : check || level ? 'caution' : 'clear';
    out.innerHTML = `<strong>${header}</strong><span>${V.ranges[w.kind]}</span>
     ${r ? `<span>${level >= 3 ? 'Обзор закрыт' : p.fog ? 'Видимость ' + r.sight + ' фт' : 'Цель видна'} · ${V.cover(r)}${bonus}</span>` : ''}
     ${check ? `<b>${check}</b>` : ''}
     ${alternatives.length ? `<button type="button" data-sight-switch>Выбрать · ${window.AtTable.esc(alternatives[0].name)}</button>` : ''}`;
    if (alternatives.length)
      out.querySelector('button').onclick = () => {
        f.elements.namedItem('weapon').value = String(alternatives[0].id);
        f.onchange();
        f.elements.namedItem('weapon').focus({ preventScroll: true });
      };
    const button = f.querySelector('[data-strike-roll]');
    button.dataset.blocked = String(p.blocked);
    button.disabled = f.dataset.paid === 'true' || p.blocked || button.dataset.waiting === 'true';
  }
  window.SightAttack = { decision, status, solo };
})();
