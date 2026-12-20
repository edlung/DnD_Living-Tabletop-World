// Shared private displays. An item's name is a label, never a rule.
(() => {
  const { esc, signed } = window.AtTable,
    e = window.EffectRules;
  const names = { ...window.TableRolls.abilities, ac: 'Защита', attack: 'Атака', damage: 'Урон' };
  const label = (k, n) => names[k] + ' ' + signed(n);
  const props = (effect = {}) =>
    [
      ...(effect.weapon ? [names[effect.ability] + ' · ' + effect.weapon] : []),
      ...(effect.weapon ? [window.SightView.ranges[effect.range ?? 'melee']] : []),
      ...Object.keys(e.bounds)
        .filter((k) => effect[k])
        .map((k) => label(k, effect[k])),
    ].join(' · ');
  const source = (p) => (p.base ? '' : '№' + p.id + ' · ') + p.name;
  const formula = (d) => (d.count > 1 ? d.count : '') + 'd' + d.sides + ' ' + signed(d.bonus);
  const attack = (w) => 'd20 ' + signed(w.attack);
  const pair = (w) => attack(w) + ' · ' + formula(w.damage);
  const name = (w) => (w.id > 2 ? '№' + w.id + ' · ' + w.name : w.name);
  const active = (h) => h.weapons.filter((w) => w.on);
  const available = (h) => h.weapons.filter((w) => !w.disabled);
  function info(p, manage) {
    const text = props(p.effect);
    const title = text || 'Без поправок';
    return manage
      ? `<button class="ef-item" data-gear-effect="${p.id}" aria-label="Свойства · ${esc(source(p))}"><b>Свойства ›</b> ${title}</button>`
      : `<small class="ef-item">${title}${text ? '' : ' · Задаёт мастер'}</small>`;
  }
  function summary(h) {
    const { base } = h.equipment;
    const diff = h.ac - base.ac;
    const changes = h.abilities.flatMap((a, i) =>
      a.score !== base.abilities[i].score ? [names[a.key] + ' ' + a.score] : [],
    );
    const worn = active(h);
    return `<button class="ef-summary" data-gear-stats>
      <span><b>Защита ${h.ac}${diff ? ' (' + signed(diff) + ')' : ''}</b><strong>Расчёт ›</strong></span>
      ${changes.length ? '<span>' + changes.join(' · ') + '</span>' : ''}
      ${worn.map((w) => '<span>' + esc(name(w)) + ' · ' + pair(w) + '</span>').join('') || '<small>Характеристики, атаки и урон</small>'}
    </button>`;
  }
  function actions(w) {
    return `<div class="ef-pair">
       <button type="button" data-attack="${w.weaponId}" aria-label="Атака · ${esc(name(w))} · ${attack(w)}" ${w.disabled ? 'disabled' : ''}>Атака <b>${attack(w)}</b></button>
       <button type="button" data-weapon="${w.weaponId}" aria-label="Урон · ${esc(name(w))} · ${formula(w.damage)}" ${w.disabled ? 'disabled' : ''}>Урон <b>${formula(w.damage)}</b></button>
    </div>`;
  }
  function sheet(h) {
    return [...h.weapons]
      .sort((a, b) => Number(b.on) - Number(a.on))
      .map(
        (w) => `<section class="ef-strike">
    <strong>${esc(name(w))}</strong><small>${names[w.ability]} ${signed(w.mod)} · Мастерство +${w.mastery}</small>
    <small>${window.SightView.ranges[window.SightRules.kind(w.weaponId, w.range)]}</small>
    <span data-condition="${w.weaponId}" class="ge-note"></span>${actions(w)}</section>`,
      )
      .join('');
  }
  function details(h) {
    const { base, bonuses, delta, worn } = h.equipment;
    const add = (n, what) => (n ? ' ' + signed(n) + ' (' + what + ')' : '');
    const lines = h.abilities.map((a, i) => {
      const before = base.abilities[i].score,
        plus = bonuses[a.key];
      return `<div><span>${names[a.key]}</span><b>${plus ? before + ' ' + signed(plus) + ' → ' : ''}${a.score} (${signed(a.modifier)})</b></div>`;
    });
    const guard = base.ac + delta.dex + bonuses.ac + (h.charms?.ac ?? 0);
    const changed = Object.entries(h.skills).filter(([k, n]) => n !== base.skills[k]);
    return `<section class="rd-box ef-stats"><h3>Защита ${h.ac}</h3>
       <p>${base.ac} по листу${add(delta.dex, 'Ловкость')}${add(bonuses.ac, 'вещи')}${add(h.charms?.ac, 'эффект')}${guard < 1 ? ' → минимум' : ' ='} ${h.ac}</p>
       </section>
       <h3>Атаки и урон</h3>
       ${[...h.weapons]
         .sort((a, b) => Number(b.on) - Number(a.on))
         .map(
           (
             w,
           ) => `<section class="rd-box"><h4>${esc(name(w))} · ${w.broken ? 'Сломано' : w.on ? 'В руке' : w.disabled ? 'Наденьте из запаса' : 'С листа'}</h4>
         ${
           w.disabled
             ? ''
             : `<p>${names[w.ability]} ${signed(w.mod)} · Мастерство +${w.mastery} к атаке</p>
           <small>Атака · d20 ${signed(w.mod)} +${w.mastery}${add(w.ownAttack, 'оружие')}${add(bonuses.attack, 'вещи')}${add(h.charms?.hit, 'эффект')}<br>
           Урон · ${formula({ ...w.damage, bonus: w.mod })}${add(w.ownDamage, 'оружие')}${add(bonuses.damage, 'вещи')}${add(h.charms?.damage, 'эффект')}</small>${actions(w)}`
         }</section>`,
         )
         .join('')}
       <section class="rd-box ef-stats"><h3>Характеристики</h3>
       ${lines.join('')}
       <small>Характеристики от 1 до 20. В скобках модификатор d20. Здоровье от временных свойств не меняется.</small>
       ${changed.length ? '<p>Навыки · ' + changed.map(([k, n]) => window.TableRolls.skills[k] + ' ' + signed(n)).join(', ') + '</p>' : ''}</section>
       <h3>Откуда поправки</h3>
       ${worn.map((p) => `<div class="ef-source"><b>${esc(source(p))}</b> · ${props(p.effect) || 'Без поправок'}<small>${p.base || p.effect?.weapon ? 'Атака и урон только этим оружием' : 'Для всего оружия'}</small></div>`).join('') || '<p>Ничего не надето. Действуют значения листа.</p>'}`;
  }
  function changes(before, after) {
    const lines = [];
    if (before.ac !== after.ac) lines.push('Защита ' + before.ac + ' → ' + after.ac);
    for (const [i, a] of after.abilities.entries()) {
      const old = before.abilities[i];
      if (old.score !== a.score)
        lines.push(
          names[a.key] + ' ' + old.score + ' → ' + a.score + ' (' + signed(a.modifier) + ')',
        );
    }
    const prior = available(before),
      next = available(after);
    for (const w of prior)
      if (!next.some((v) => v.weaponId === w.weaponId))
        lines.push(name(w) + ' · Броски недоступны');
    for (const w of next) {
      const old = prior.find((v) => v.weaponId === w.weaponId);
      if (!old || pair(w) !== pair(old))
        lines.push(name(w) + ' · ' + (old ? pair(old) + ' → ' : '') + pair(w));
    }
    return lines;
  }
  window.EffectView = {
    props,
    info,
    summary,
    actions,
    details,
    sheet,
    name,
    changes,
    active,
    available,
    formula,
  };
})();
