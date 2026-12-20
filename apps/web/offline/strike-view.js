// Presentation shared by the book and the sheet. Only the book knows enemy stats.
(() => {
  const S = window.StrikeRules,
    { esc, signed } = window.AtTable;
  const random = (n) => window.LighthouseDiceAssets.rollValue(n);
  const weapons = (h) =>
    window.EffectView.available(h).map((w) => {
      const { count, sides, bonus } = w.damage;
      return {
        id: w.id,
        name: window.EffectView.name(w),
        kind: window.SightRules.kind(w.weaponId, w.range),
        profile: { count, sides, bonus, hit: w.attack },
      };
    });
  const mode = (v) => (v === 1 ? 'Преимущество' : v === -1 ? 'Помеха' : 'Обычный бросок');
  const verdict = { miss: 'Промах', hit: 'Попадание', critical: 'Критическое попадание' };
  function modal(title) {
    const d = document.createElement('dialog');
    d.className = 'strike rd-dialog';
    d.setAttribute('aria-labelledby', 'strike-heading');
    d.innerHTML = `<header><h2 id="strike-heading">${esc(title)}</h2><button aria-label="Закрыть" data-strike-close>×</button></header>
    <div class="rd-body"><p data-strike-notice role="status" hidden></p><div class="rd-deck" data-strike-body></div></div>`;
    const root = d.querySelector('[data-strike-body]'),
      text = d.querySelector('[data-strike-notice]');
    const notice = (msg) => {
      text.textContent = msg;
      text.hidden = !msg;
      if (msg) d.scrollTop = 0;
    };
    document.body.append(d);
    d.querySelector('[data-strike-close]').onclick = () => d.close();
    d.addEventListener('close', () => d.remove());
    return { d, root, notice };
  }
  const number = (key, label, value, min, max, req = true) =>
    `<label>${label}<input type="number" name="${key}" min="${min}" max="${max}" step="1" value="${value}" ${min >= 0 ? 'inputmode="numeric"' : ''} ${req ? 'required' : ''}></label>`;
  const attackMath = (p, extra) => 'd20 ' + signed(p.hit) + (extra ? ' ' + signed(extra) : '');
  const damageMath = (p) => window.EffectView.formula(p);
  const targetName = (t) => '№' + (t.index + 1) + ' · ' + t.name;
  const select = (key, label, options) =>
    `<label>${label}<select name="${key}">${options.map(([id, name]) => `<option value="${id}">${esc(name)}</option>`).join('')}</select></label>`;
  function form(arms, targets, offer, fixed = offer?.exit !== undefined) {
    const free = !targets;
    const aims = targets?.map((t) => [
      t.index,
      targetName(t) +
        (offer ? '' : ' · Защита ' + t.ac + ' · Здоровье ' + t.hp + (t.temp ? ' + ' + t.temp : '')),
    ]);
    const modes = [0, 1, -1].map((a) => [a, mode(a)]);
    return `<div class="strike-pair">${free ? number('ac', 'Защита цели', '', 1, 99) : fixed ? `<strong class="reach-target">${esc(aims[0][1])}<input type="hidden" name="target" value="${aims[0][0]}"></strong>` : select('target', 'Цель', aims)}
      ${select(
        'weapon',
        'Оружие',
        arms.map((w) => [w.id, w.name]),
      )}</div>
     <div class="sg-check" data-sight-check aria-live="polite"></div>
     <div class="strike-info" data-strike-preview aria-live="polite"></div>
     ${
       offer
         ? ''
         : `<details data-strike-settings><summary>Условия и свои кубики</summary>
       <div class="rd-deck">
       ${free ? window.SightAttack.solo : ''}
       <div class="strike-pair">${select('adv', 'Бросок', modes)}${number('extra', 'К атаке ±', 0, -20, 20)}</div>
       <small>Для своих кубиков укажите выпавшие значения d20. Пустые поля — бросить здесь. Урон бросится автоматически.</small>
       <div class="strike-pair">${number('first', 'Свой d20', '', 1, 20, false)}${number('second', 'Второй d20', '', 1, 20, false)}</div>
       ${free ? `<div class="strike-pair">${number('hp', 'Здоровье цели', '', 0, 999, false)}${number('temp', 'Временные', 0, 0, 999)}</div>` : ''}
       </div></details>`
     }`;
  }
  function setup(f, arms, targets, offer) {
    const field = (k) => f.elements.namedItem(k);
    const num = (k) => Number(field(k)?.value);
    function values() {
      const adv = offer?.adv ?? num('adv'),
        extra = offer?.extra ?? num('extra');
      const weapon = num('weapon'),
        target = num('target');
      const plan = window.SightAttack.decision(f, arms, targets, weapon, target, adv);
      const manual =
        offer || !field('first').value
          ? null
          : plan.adv
            ? [num('first'), num('second')]
            : [num('first')];
      return { weapon, target, adv, extra, manual, plan };
    }
    function preview() {
      const data = values();
      const { weapon, target, extra, manual, plan } = data;
      const adv = plan.adv;
      window.SightAttack.status(f, arms, targets, data);
      if (!offer) {
        const a = field('first'),
          b = field('second');
        b.disabled = b.parentElement.hidden = !adv;
        b.required = !!(adv && a.value);
        a.required = !!(adv && b.value);
        if (!targets) field('hp').required = num('temp') > 0;
      }
      const w = arms.find((a) => a.id === weapon);
      const aim = targets?.find((t) => t.index === target);
      const base = aim ? aim.ac : num('ac');
      const ac = base ? base + plan.bonus : 0;
      const vs = offer
        ? 'Защиту проверит книга'
        : S.num(ac, 104, 1)
          ? 'Против защиты ' + ac
          : 'Введите защиту цели';
      f.querySelector('[data-strike-preview]').textContent =
        `${w.name} · ${attackMath(w.profile, extra)} · ${mode(adv)} · ${vs} · Урон ${damageMath(w.profile)}${manual ? ' · Свой d20 · ' + manual.join(' и ') : ''}`;
    }
    f.oninput = f.onchange = preview;
    f.addEventListener(
      'invalid',
      (e) => {
        const wrap = e.target.closest('details');
        if (wrap) wrap.open = true;
      },
      true,
    );
    preview();
    return values;
  }
  const hpLine = (hp, temp, amount) => {
    const after = S.absorb(hp, temp, amount);
    return (
      'Здоровье ' +
      hp +
      ' → ' +
      after.hp +
      (temp ? ' · Временные ' + temp + ' → ' + after.temp : '')
    );
  };
  const effects = (e) =>
    !e
      ? ''
      : '<small>' +
        [
          e.help ? 'Помощь союзника' : '',
          e.dodge ? 'Уклонение цели' : '',
          e.down ? 'Цель лежит' : '',
          e.crawl ? 'Атакующий лежит' : '',
          e.held ? 'В захвате' : '',
        ]
          .filter(Boolean)
          .join(' · ') +
        '</small>';
  function receipt(r) {
    const { status, damage, outcome } = r;
    const state =
      outcome === 'miss'
        ? 'Урона нет'
        : !damage
          ? 'Урон 0'
          : status === 'waiting'
            ? 'Мастер подтверждает урон'
            : status === 'cancel'
              ? 'Урон отменён'
              : 'Урон применён';
    return `<section class="rd-box strike-verdict" data-result="${outcome}">
      <small>${r.exit !== undefined ? 'Провоцированная атака · ' : r.prepared ? 'Подготовленная атака · ' : ''}Раунд ${r.round} · Атака №${r.n}</small>
      <b>${esc(r.actor)} → ${esc(targetName({ name: r.target, index: r.index }))}</b>
      <h3>${verdict[outcome]}${damage ? ' · Урон ' + damage : ''}</h3>
      ${effects(r.effects)}
      ${r.distance ? `<small>${r.distance} фт · ${mode(r.mode)}${r.cover ? ' · Укрытие +' + r.cover : ''}</small>` : ''}
      <p>d20 · ${r.dice.join(' и ')}${r.dice.length > 1 ? ' → ' + r.face : ''} ${signed(r.total - r.face)} = ${r.total}${r.ownDefense ? ' против вашей защиты ' + r.ownDefense : ''}</p>
      ${r.hits.length ? `<small>Урон · ${r.hits.join(' + ')} ${signed(r.bonus)} = ${r.damage}${r.absorbed ? ' · Временные поглотили ' + r.absorbed : ''}</small>` : ''}
      <strong>${state}</strong></section>`;
  }
  function details(roll, hp, temp) {
    const { total, face, outcome, damage } = S.result(roll);
    const { profile: p, dice, extra, hits, ac, adv } = roll;
    const why =
      face === 20
        ? 'На кубике 20 · Двойные кубики урона'
        : face === 1
          ? 'На кубике 1 · Автоматический промах'
          : total === ac
            ? 'Ровно по защите · Попадание'
            : total > ac
              ? 'Итог выше защиты'
              : 'Итог ниже защиты';
    return `<section class="rd-box strike-verdict" data-result="${outcome}">
     <h3>${verdict[outcome]}${outcome !== 'miss' ? ' · Урон ' + damage : ''}</h3>
     <p>${adv ? mode(adv) + ' · ' + dice.join(' и ') + ' → ' : ''}${face} ${signed(p.hit)}${extra ? ' ' + signed(extra) : ''} = <b>${total}</b> против защиты <b>${ac}</b></p>
     <small>${why}</small>
     ${hits.length ? `<p>Урон · ${hits.length}d${p.sides} · ${hits.join(' + ')} ${signed(p.bonus)} = <b>${damage}</b>${hits.reduce((a, b) => a + b, p.bonus) < 0 ? ' (минимум 0)' : ''}</p>` : '<p>Урона нет. Здоровье не изменилось.</p>'}
     ${hp !== null && damage ? `<strong>${hpLine(hp, temp, damage)}</strong>` : ''}
     </section>`;
  }
  window.StrikeView = {
    effects,
    random,
    weapons,
    verdict,
    modal,
    form,
    setup,
    receipt,
    details,
    targetName,
  };
})();
