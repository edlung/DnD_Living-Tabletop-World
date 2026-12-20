// The agreed rule is shown verbatim to the DM before approval. The result
// is rendered from an individual projection, never by rolling on the phone.
(() => {
  const R = window.PulseRules,
    A = window.AreaRules,
    C = window.CharmRules;
  const { esc } = window.AtTable,
    { signed } = window.SpellRules;
  const op = { damage: 'Урон', heal: 'Лечение', save: 'Спасбросок' };
  const phase = { start: 'Начало хода', end: 'Конец хода' };
  const pass = { end: 'Снять эффект', half: 'Половина урона', skip: 'Без урона в этот раз' };
  const options = (map) =>
    Object.entries(map)
      .map(([k, v]) => `<option value="${k}">${v}</option>`)
      .join('');
  const select = (key, label, items) =>
    `<label>${label}<select data-pulse-${key}>${options(items)}</select></label>`;
  const count = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [i, i || 'Без кубиков']));
  const dice = Object.fromEntries(R.dice.map((i) => [i, 'd' + i]));
  function editor() {
    return `<div class="pulse-form">
     ${select('op', '<span class="pulse-title">Каждый ход цели</span>', { '': 'Без повторения', damage: 'Периодический урон', heal: 'Периодическое лечение', save: 'Повторный спасбросок' })}
     <div data-pulse-fields hidden>
       ${select('when', 'Когда применять', phase)}
       <div data-pulse-roll>
         <div class="pulse-pair">${select('count', 'Кубики', count)}${select('die', 'Грани', dice)}</div>
         <label><span data-pulse-fixed></span><input type="number" min="0" max="999" inputmode="numeric" data-pulse-plus></label>
       </div>
       ${select('stat', 'Повторный спасбросок', { '': 'Нет', ...A.stats })}
       <div data-pulse-saving>
         ${select('time', 'Когда бросать', phase)}
         <label><span data-pulse-source></span><input type="number" min="1" max="30" inputmode="numeric" data-pulse-dc></label>
         ${select('pass', 'При успехе', pass)}
         <small data-pulse-hint></small>
       </div>
     </div>
   </div>`;
  }
  const control = (root, k) => root.querySelector('[data-pulse-' + k + ']');
  function reset(root, dc, p) {
    const defaults = {
      op: p?.op ?? '',
      when: p?.when ?? 'start',
      count: p?.count ?? 1,
      die: p?.die ?? 6,
      plus: p?.plus ?? 0,
      stat: p?.save?.stat ?? '',
      time: p?.save?.when ?? 'end',
      dc: p?.save?.dc ?? dc ?? 13,
      pass: p?.save?.pass ?? 'end',
    };
    for (const [k, value] of Object.entries(defaults)) control(root, k).value = String(value);
  }
  function read(root, dc, locked) {
    const get = (k) => control(root, k),
      val = (k) => get(k).value;
    const op = val('op'),
      only = op === 'save',
      n = only ? 0 : +val('count');
    get('op').disabled = locked;
    get('fields').hidden = !op;
    if (!op) return {};
    for (const e of get('fields').querySelectorAll('select,input')) e.disabled = locked;
    get('roll').hidden = only;
    get('die').disabled = locked || !n;
    get('fixed').textContent = n ? 'Прибавить к броску · 0–999' : 'Постоянное значение · 1–999';
    get('plus').min = n ? 0 : 1;
    const stat = get('stat');
    stat.options[0].disabled = only;
    if (only && !stat.value) stat.value = 'dex';
    const when = val('when'),
      time = only ? when : val('time'),
      same = when === time;
    get('time').parentElement.hidden = only;
    const limited = op !== 'damage' || !same;
    get('pass').parentElement.hidden = limited;
    get('saving').hidden = !stat.value;
    get('dc').disabled = locked || !!dc;
    if (dc) get('dc').value = String(dc);
    get('source').textContent = dc ? 'СЛ заклинаний Аси' : 'Сложность · от 1 до 30';
    const result = limited ? 'end' : val('pass');
    get('hint').textContent =
      (same && !only ? 'Сначала спасбросок. ' : '') +
      (result === 'end'
        ? 'Успех снимет эффект с этой цели.'
        : 'При успехе эффект останется до следующей проверки.');
    const save = stat.value
      ? { stat: stat.value, dc: get('dc').valueAsNumber, when: time, pass: result }
      : null;
    return {
      pulse: {
        op,
        when,
        count: n,
        die: +val('die'),
        plus: only ? 0 : get('plus').valueAsNumber,
        save,
      },
    };
  }
  function error(p) {
    if (!p || R.valid(p)) return '';
    if (p.save && !R.num(p.save.dc, 30, 1)) return 'Введите целую сложность от 1 до 30.';
    return 'Выберите кубики или укажите целое значение от 1 до 999.';
  }
  const formula = (p) =>
    p.count ? p.count + 'd' + p.die + (p.plus ? ' +' + p.plus : '') : String(p.plus);
  function summary(p) {
    if (!p || !R.valid(p)) return '';
    const s = p.save;
    const when = (t) => (t === 'start' ? 'в начале' : 'в конце');
    return [
      p.op !== 'save' ? op[p.op] + ' ' + formula(p) + ' ' + when(p.when) + ' хода цели' : '',
      s
        ? 'Спасбросок ' +
          A.stats[s.stat] +
          ' · СЛ ' +
          s.dc +
          ' ' +
          when(s.when) +
          ' хода · успех — ' +
          pass[s.pass].toLowerCase()
        : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  const label = (t) =>
    [!t.pulse || t.kind !== 'note' ? C.title(t.kind) : '', summary(t.pulse)]
      .filter(Boolean)
      .join(' · ');
  function result(e) {
    const values = [];
    if (e.ok !== undefined)
      values.push(e.ended ? 'Успех · Эффект снят' : e.ok ? 'Успех' : 'Провал');
    if (e.applies && !e.ended) {
      if (e.blocked) values.push('Урона нет');
      else if (e.from === undefined) values.push(op[e.op] + ' · Применено');
      else {
        const actual = Math.abs(e.from - e.after) + e.buffer - e.temp;
        values.push(
          op[e.op] +
            ' ' +
            actual +
            (actual === 0 ? (e.op === 'heal' ? ' · Здоровье полное' : ' · Без потерь') : ''),
        );
      }
    }
    return values.join(' · ');
  }
  function detail(e, v) {
    const { pulse: p, check: t } = e;
    const parts = [];
    if (t) {
      const mod = t.auto
        ? 'Автопровал по состоянию'
        : [
            'd20 · ' + t.rolls.join(' и ') + (t.rolls.length > 1 ? ' → ' + e.roll : ''),
            signed(t.mod),
            t.charm ? signed(t.charm) + ' (эффект)' : '',
            t.fatigue ? '−' + t.fatigue * 2 + ' (усталость)' : '',
            '= ' + e.total,
            t.dodge ? 'Уклонение' : '',
            t.bound ? 'Обездвиженность' : '',
          ]
            .filter(Boolean)
            .join(' ');
      parts.push(A.stats[p.save.stat] + ' · СЛ ' + p.save.dc + ' · ' + mod);
    }
    if (p && e.applies && !e.blocked) {
      parts.push(
        [
          p.count
            ? formula(p) +
              ' · ' +
              e.faces.join(' + ') +
              (p.plus ? ' + ' + p.plus : '') +
              ' = ' +
              e.raw
            : 'По эффекту ' + formula(p),
          e.half ? '½ за успех' : '',
          e.resist ? '½ за окаменение' : '',
          e.amount !== e.raw ? 'Итого ' + e.amount : '',
          p.op === 'heal' && e.amount > e.after - e.from ? 'Достигнут максимум здоровья' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      );
      parts.push(
        'Здоровье ' +
          e.from +
          ' → ' +
          e.after +
          (e.buffer !== e.temp ? ' · Временные ' + e.buffer + ' → ' + e.temp : ''),
      );
    }
    return `<article class="pulse-event" data-pulse-result="${e.applies && !e.blocked ? e.op : 'save'}"><small>Раунд ${e.round} · ${phase[e.when]} · №${e.to + 1} ${esc(v.names[e.to])}</small>
      <strong>${esc(e.name)} · ${result(e)}</strong>${parts.map((line) => '<span>' + line + '</span>').join('')}</article>`;
  }
  function history(v) {
    const [e, ...older] = v.events;
    if (!e) return '';
    return (
      detail(e, v) +
      (older.length
        ? `<details class="pulse-older"><summary>Предыдущие результаты · ${older.length}</summary>${older.map((ev) => detail(ev, v)).join('')}</details>`
        : '')
    );
  }
  function tag(v, round) {
    const e = v.events[0];
    return e && round - e.round >= 0 && round - e.round <= 1
      ? 'Р. ' + e.round + ' · №' + (e.to + 1) + ' · ' + e.name + ' · ' + result(e)
      : '';
  }
  const short = (p) => op[p.op] + (p.op === 'save' ? '' : ' ' + formula(p)) + ' · ' + phase[p.when];
  window.PulseView = { short, editor, reset, read, error, summary, label, tag, history };
})();
