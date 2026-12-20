(() => {
  const { esc, signed } = window.AtTable;
  const r = window.RoadRules,
    t = window.CalendarTime,
    book = window.RoadBook;
  const skill = (k) => window.TableRolls.skills[k] ?? 'Без проверки';
  const total = (v) => v.face + v.bonus;
  const math = (v) => 'd20 · ' + v.face + ' ' + signed(v.bonus) + ' = ' + total(v);
  const has = (a) => !!(a.action || a.roll);
  const count = (p) => Object.values(p.answers).filter(has).length;
  function heading(d, io) {
    const w = window.WeatherRules,
      wx = w.current(d);
    const now = window.CalendarRules.clock(d).now;
    const place = book && window.SeaChart.current(window.ChartBook.snapshot())?.name;
    return `<div class="rd-context"><strong>${t.describe(now)}</strong>
 <span>${[place, wx && w.title(wx), io.local && 'Отдельная партия на этом устройстве'].filter(Boolean).map(esc).join(' · ')}</span></div>`;
  }
  function card(p) {
    return `<section class="rd-clue" data-road-scene>
 <small>${esc(p.place) || 'В пути'} · ${t.stamp(p.at)}</small>
 <h3>${esc(p.sign)}</h3>
 ${p.reveal ? `<p data-road-known>${esc(p.reveal)}</p>` : ''}
 <b>${skill(p.skill)}</b></section>`;
  }
  function overview(s, io) {
    const last = s.log[0];
    return (
      (last
        ? `<section class="rd-box"><small>Последняя встреча · ${t.stamp(last.ended)}</small>
 <strong>${esc(last.sign)}</strong><p>${esc(last.outcome)}</p><loot-link road="${last.id}"></loot-link><button data-road-history>Весь журнал · ${s.log.length}</button></section>`
        : '') +
      (book
        ? book.start()
        : io.local
          ? `<section class="rd-box"><h3>Встреча на своём листе</h3>
 <p>Запишите ситуацию, бросьте d20 за своего героя и отметьте итог. Для игры с мастером войдите по коду.</p>
 <button class="rd-main" data-road-new>Записать встречу</button></section>`
          : `<section class="rd-box"><h3>Путь свободен</h3><p>Когда мастер опишет встречу, здесь можно будет выбрать действие и пройти проверку за своего героя.</p></section>`)
    );
  }
  function edit(v) {
    return `<form data-road-form>
 <div class="rd-line"><h3>${esc(v.name)}</h3><button type="button" data-road-discard>Отмена</button></div>
 ${v.source ? `<small>${esc(v.source)} · только мастеру</small>` : ''}
 <section class="rd-box">
 <h4>${book ? 'Что увидит команда' : 'Что произошло'}</h4>
 <label>Место · необязательно<input name="place" value="${esc(v.place)}" maxlength="64" placeholder="У моста"></label>
 <label>Что заметили герои<textarea name="sign" required maxlength="100" rows="2" placeholder="За поворотом хрустнула ветка.">${esc(v.sign)}</textarea></label>
 <label>Проверка<select name="skill">${r.skills.map((k) => `<option value="${k}" ${v.skill === k ? 'selected' : ''}>${skill(k)}</option>`).join('')}</select></label>
 </section>${book ? book.fields(v) : ''}
 <small>${book ? 'Сначала на листы уйдут только место, описание и название проверки. ТВ выключено для этой встречи.' : 'Запись останется в этой партии на устройстве.'}</small>
 <div role="alert" data-road-conflict></div><button class="rd-main" data-road-publish>${book ? 'Объявить встречу' : 'Начать встречу'}</button>
 </form>`;
  }
  const actions = ['Осмотреться', 'В укрытие', 'Переговоры', 'Обойти', 'Помочь'];
  function response(p, io) {
    const k = io.id,
      a = p.answers[k];
    const bonus =
      p.skill && !io.linked
        ? window.TableRolls.bonus(window.GrowthStats.current(k), p.skill)
        : null;
    return `<section class="rd-box">
 <h3>${r.names[k]} · ваш ход</h3>
 ${
   p.skill
     ? a.roll
       ? `<output data-road-result>${math(a.roll)}</output>${io.local ? `<button data-road-reset="${k}">Разрешить повтор…</button>` : ''}`
       : `<button class="rd-main" data-road-roll="${k}">${skill(p.skill)} · d20 ${bonus === null ? '' : signed(bonus)}</button>`
     : ''
 }
 <small>${io.local ? 'Ваше действие' : (io.linked && p.skill ? 'Бонус берётся из книги. ' : '') + 'Действие и итог броска увидят мастер и команда.'}</small>
 <div class="rd-choices">${actions.map((v, i) => `<button data-road-act="${i}" aria-pressed="${a.action === v}">${v}</button>`).join('')}</div>
 <form data-road-reply><label>Свой ход<input name="action" placeholder="Как вы поступите?" maxlength="120" required></label>
 <button>Отправить действие</button></form>
 ${a.action ? `<div class="rd-line"><span>${esc(a.action)}</span><button data-road-clear>Отозвать</button></div>` : ''}
 </section>`;
  }
  function row(p, k, g, control) {
    const a = p.answers[k],
      roll = a.roll;
    return `<div class="rd-person"><div><strong>${r.names[k]}</strong> · ${esc(a.action) || (roll ? 'Бросок учтён' : 'Ждём действия')}
 ${roll ? `<output>${math(roll)}${g ? ' · ' + (total(roll) >= g.dc ? 'Успех' : 'Неудача') : ''}</output>` : ''}</div>
 ${control && p.skill ? `<button data-road-${roll ? 'reset' : 'roll'}="${k}" aria-label="${roll ? 'Разрешить повтор' : 'Бросить d20'} · ${r.names[k]}">${roll ? 'Повтор…' : 'Бросить d20'}</button>` : ''}</div>`;
  }
  function team(p, g, control = false) {
    return `<section class="rd-box"><h4>Действия · ${count(p)} из 3</h4>
 ${r.ids.map((k) => row(p, k, g, control)).join('')}
 ${control && p.skill ? '<small>Можно бросить за героя без телефона. Чтобы разрешить повтор, подтвердите сброс результата.</small>' : ''}</section>`;
  }
  function active(s, io) {
    const p = s.live;
    return (
      card(p) +
      (book ? book.guide(s) : response(p, io)) +
      (!io.local ? team(p, s.guide, !!book) : '') +
      (io.manage
        ? `<button class="rd-main" data-road-end>Подвести итог</button>`
        : '<p>Мастер определит исход и подтвердит продолжение пути.</p>') +
      (book
        ? `<button data-road-screen aria-pressed="${p.screen}">${p.screen ? 'Снять описание с карты ТВ' : 'Описание на карту ТВ…'}</button>
 <small>На карте ТВ появится только текст «Что заметили герои». Карту включите с пульта.</small>${book.field()}`
        : '')
    );
  }
  const outcomes = ['Путь свободен', 'Договорились', 'Обошли стороной', 'Отступили', 'Бой окончен'];
  function finish(s, v) {
    return `<form data-road-form><div class="rd-line"><h3>Итог встречи</h3><button type="button" data-road-discard>Назад</button></div>
 <section class="rd-box"><strong>${esc(v.sign)}</strong>
 ${book && s.live?.id === v.id ? `<details class="rd-box"><summary>Сверить действия · ${count(s.live)} из 3</summary>${team(s.live, s.guide)}</details>` : ''}
 <div class="rd-choices">${outcomes.map((v, i) => `<button type="button" data-road-summary="${i}">${v}</button>`).join('')}</div>
 <label>${book ? 'Итог для команды' : 'Итог'}<textarea name="outcome" rows="3" maxlength="240" required>${esc(v.outcome)}</textarea></label>
 <label>Задержка в минутах<input type="number" inputmode="numeric" name="minutes" value="${v.minutes}" min="0" max="1440" required></label>
 <div class="rd-row">${[0, 10, 30, 60].map((n) => `<button type="button" data-road-delay="${n}">${n || 'Без'}${n ? ' мин' : ' задержки'}</button>`).join('')}</div>
 <div data-road-time></div></section>
 <small>Сохранятся действия, броски и итог. Маршрут, урон, припасы, усталость и бой отмечайте отдельно.</small>
 <div role="alert" data-road-conflict></div>
 <button class="rd-main" data-road-publish>Завершить встречу…</button></form>`;
  }
  function estimate(d, n) {
    const now = window.CalendarRules.clock(d).now,
      at = now + n;
    if (!Number.isInteger(n) || n < 0 || n > 1440 || !window.CalendarRules.minute(at)) return null;
    const due = t.agenda(d).filter((x) => !x.done && x.at > now && x.at <= at);
    return [
      n ? t.stamp(now) + ' → ' + t.stamp(at) : 'Без перевода часов',
      ...(due.length
        ? [
            'До конца задержки · ' + due.length,
            ...due.slice(0, 3).map((x) => t.stamp(x.at) + ' · ' + x.title),
          ]
        : []),
    ].join('\n');
  }
  function history(s) {
    return `<h3>Журнал встреч · ${s.log.length}</h3>${s.log.length ? '<small>Последние 12 итогов этой партии</small>' : '<p>Здесь появятся завершённые встречи.</p>'}${s.log
      .map(
        (
          p,
          i,
        ) => `<details class="rd-box" ${i ? '' : 'open'}><summary>${t.stamp(p.ended)} · ${esc(p.outcome)}</summary>
 ${card(p)}<p>Задержка · ${p.minutes} мин</p>
 ${r.ids
   .filter((k) => has(p.answers[k]))
   .map((k) => row(p, k))
   .join('')}</details>`,
      )
      .join('')}`;
  }
  function compare(s, put) {
    if (s.guide)
      put(
        'За ширмой · встреча',
        [r.disclosure(s.guide), s.guide.hint, 'СЛ ' + s.guide.dc].join(' · '),
      );
    for (const [i, p] of [s.live, ...s.log].entries()) {
      if (!p) continue;
      const label = i ? 'Встреча · ' + i : 'Встреча сейчас';
      put(
        label,
        [
          t.stamp(p.at),
          p.place,
          p.sign,
          p.reveal,
          skill(p.skill),
          p.screen ? 'Карта ТВ' : '',
          p.outcome,
          p.minutes && p.minutes + ' мин',
          p.outcome && t.stamp(p.ended),
        ]
          .filter(Boolean)
          .join(' · '),
      );
      r.ids.forEach((k) => {
        const a = p.answers[k];
        if (has(a))
          put(
            label + ' · ' + r.names[k],
            [a.action, a.roll && math(a.roll)].filter(Boolean).join(' · '),
          );
      });
    }
  }
  window.RoadView = {
    heading,
    overview,
    edit,
    active,
    finish,
    estimate,
    history,
    actions,
    outcomes,
    compare,
    count,
    skill,
  };
})();
