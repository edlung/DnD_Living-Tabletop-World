// A phone proposes an endpoint. The DM preview uses the same planner.
(() => {
  const M = window.MoveRules,
    R = window.SightRules;
  const { esc } = window.AtTable,
    cell = window.SightView.cell;
  function open(f, io) {
    if (document.querySelector('.battle-editor[open]')) return;
    const { phone = false, review, live } = io;
    const d = document.createElement('dialog');
    d.className = 'battle-editor walk';
    d.setAttribute('aria-labelledby', 'walk-heading');
    const names = f.pieces.map(
      (p, i) => '№' + (i + 1) + ' · ' + esc(p.name) + ' · ' + cell(R.index(p)),
    );
    const options = names.map((name, i) => `<option value="${i}">${name}</option>`).join('');
    d.innerHTML = `<div class="move-desk">
    <section class="move-panel">
    <h2 id="walk-heading">${review ? 'Путь игрока' : phone ? 'Ваше движение' : 'Перемещение'}</h2>
    ${!phone && !review ? `<label class="walk-who">Фигура<select name="piece">${options}</select></label>` : `<strong>${names[io.actor]}</strong>`}
    <p data-moving-other hidden></p>
    <p data-starting-stats></p>
    <div class="walk-balance"><strong data-walk-balance></strong><span data-walk-used></span></div>
    <div class="walk-info" role="status"><p data-destination></p><p data-wx-distance></p></div>
    <div class="walk-modes">
     <label><input data-walk-escape type="checkbox"> <span>Отход</span></label>
     <label><input data-walk-dash type="checkbox"> <span>Рывок</span></label>
     ${!phone && !review ? '<label><input data-walk-place type="checkbox"> Без расхода</label>' : ''}
    </div>
    <p data-walk-risk role="status" hidden></p>
    <div role="alert" data-walk-notice hidden></div>
    <div class="walk-actions">
      <button class="solid" data-confirm-move disabled></button>
      <button class="subtle" data-cancel-move>${review ? 'Позже' : 'Отмена'}</button>
    </div>
    ${review ? '<button data-walk-reject>Отклонить путь</button>' : ''}
    </section>
    <div class="walk-map">
      <div class="move-board"></div>
      <div class="walk-legend"><span>Число — цена пути в футах</span><b>×2 · Трудная местность</b></div>
    </div>
    ${review ? '' : `<label class="walk-address">Выбрать по адресу<select data-walk-to></select></label>`}
    </div>`;
    document.body.append(d);
    const find = (s) => d.querySelector(s);
    const select = find('[name=piece]'),
      go = find('[data-confirm-move]'),
      dash = find('[data-walk-dash]'),
      retreat = find('[data-walk-escape]'),
      place = find('[data-walk-place]'),
      pick = find('[data-walk-to]');
    const notice = find('[data-walk-notice]');
    function say(text = '') {
      notice.hidden = !text;
      notice.textContent = text;
    }
    let actor = io.actor,
      to = review?.to ?? R.index(f.pieces[actor]),
      busy = false,
      choice,
      previous;
    const board = window.MoveView.board(find('.move-board'), f, (i) => {
      if (!review && !busy) {
        to = i;
        say();
        draw();
      }
    });
    if (select) {
      select.value = String(actor);
      select.onchange = () => {
        actor = Number(select.value);
        to = R.index(f.pieces[actor]);
        retreat.checked = dash.checked = place.checked = false;
        say();
        draw();
      };
      place.onchange = () => {
        dash.checked = false;
        draw();
      };
    }
    if (pick)
      pick.onchange = () => {
        to = Number(pick.value);
        say();
        draw();
      };
    if (review) {
      dash.checked = review.dash;
      retreat.checked = !!review.escape;
      find('[data-walk-reject]').onclick = () => {
        io.reject();
        d.close();
      };
    }
    retreat.onchange = dash.onchange = () => {
      say();
      draw();
    };
    function draw() {
      const t = io.read(actor);
      if (!t) return d.close();
      const other = actor !== f.turn;
      const correct = other || !!place?.checked;
      const origin = R.index(f.pieces[actor]);
      const cells = M.search(f, actor, t);
      const c = cells[to],
        trip = M.route(cells, to);
      const risks =
        !correct && trip && !t.safe
          ? (io.risks?.(trip.path) ?? window.ReachRules.exits(f, actor, trip.path))
          : [];
      const showRetreat = !correct && !t.safe && (review ? !!review.escape : !!risks.length);
      if (!showRetreat) retreat.checked = false;
      const canDash = M.canDash(t) && !correct;
      if (!canDash) dash.checked = false;
      const left = M.left(t, dash.checked);
      const allowed = correct ? !c.wall && c.n === undefined : trip && trip.cost <= left;
      retreat.parentElement.hidden = !showRetreat;
      retreat.disabled = busy || !!review || !t.escapeKey;
      retreat.nextElementSibling.textContent = t.escapeKey
        ? 'Отход · ' + (t.escapeKey === 'slip' ? 'бонусное' : 'действие')
        : 'Отход недоступен';
      const price = window.ReachRules.cost(t, dash.checked, retreat.checked);
      const risk = find('[data-walk-risk]'),
        edge = risks[0];
      risk.hidden = correct || (!edge && !t.safe && !retreat.checked);
      risk.dataset.safe = String(!!price && (t.safe || retreat.checked));
      risk.textContent = risk.hidden
        ? ''
        : !price
          ? 'Не хватает действий на рывок и отход. Выберите один вариант.'
          : t.safe || retreat.checked
            ? 'Отход · До конца хода движение не вызывает атак.'
            : (phone ? 'Возможна провоцированная атака' : 'Провоцированная атака') +
              ' · ' +
              [...new Set(risks.map((e) => e.step))]
                .map((step) => {
                  const same = risks.filter((e) => e.step === step);
                  return (
                    cell(same[0].from) +
                    ' → ' +
                    cell(same[0].to) +
                    ' · ' +
                    same.map((e) => '№' + (e.who + 1)).join(', ')
                  );
                })
                .join(' / ') +
              (phone ? ' · Проверит мастер' : ' · Удар до выхода');
      const alert = find('[data-moving-other]');
      alert.hidden = !other;
      alert.textContent = other
        ? 'Ход остаётся у №' + (f.turn + 1) + ' · ' + f.pieces[f.turn].name
        : '';
      const why = find('[data-starting-stats]');
      why.textContent = [
        io.stats?.(actor),
        correct ? '' : t.why,
        !correct && !t.boost && !t.dashKey && !t.noDash && t.speed ? 'Нет действия для рывка' : '',
        !correct && t.step === 10 ? 'Погода · 10 фт за клетку' : '',
      ]
        .filter(Boolean)
        .join(' · ');
      why.hidden = !why.textContent;
      const total = !t.speed ? 0 : t.speed + (t.boost || (dash.checked ? t.speed : 0));
      find('[data-walk-balance]').textContent = correct
        ? 'Расстановка · Без расхода'
        : 'Осталось ' + left + ' из ' + total + ' фт';
      find('[data-walk-used]').textContent = correct
        ? 'Исправление позиции мастером'
        : 'Скорость ' + t.speed + ' · Потрачено ' + t.spent + (t.boost ? ' · Рывок учтён' : '');
      const dest = find('[data-destination]'),
        info = find('[data-wx-distance]');
      dest.textContent = cell(origin) + (to === origin ? ' · Выберите клетку' : ' → ' + cell(to));
      info.textContent = '';
      if (to !== origin && (!correct || !allowed)) {
        if (!trip) dest.textContent += ' · ' + window.MoveView.describe(c, f);
        else {
          dest.textContent += ' · ' + (trip.path.length - 1) + ' кл.';
          const summary = [
            trip.hard ? '×2 на ' + trip.hard + ' кл.' : '',
            t.crawl ? 'ползком' : '',
          ].filter(Boolean);
          summary.push(
            allowed
              ? 'останется ' + (left - trip.cost) + ' фт'
              : 'не хватает ' + (trip.cost - left) + ' фт',
          );
          info.textContent = trip.cost + ' фт · ' + summary.join(' · ');
        }
      }
      info.hidden = !info.textContent;
      find('.walk-info').dataset.warning = String(to !== origin && !allowed);
      dash.disabled = busy || !!review;
      dash.parentElement.hidden = !canDash || (!!review && !dash.checked);
      dash.nextElementSibling.textContent =
        'Рывок +' +
        t.speed +
        ((price?.dashKey ?? t.dashKey) === 'cunningDash' ? ' · бонусное' : ' · действие');
      if (place) place.parentElement.hidden = other;
      if (select) select.disabled = busy;
      if (pick) {
        const mark = JSON.stringify([t, correct, actor]);
        if (previous !== mark) {
          pick.innerHTML = cells
            .map(
              (c) =>
                `<option value="${c.i}">${cell(c.i)} · ${esc(correct && !c.wall && c.n === undefined ? 'Без расхода' : window.MoveView.describe(c, f).replace(' · Трудная местность', ' · ×2'))}</option>`,
            )
            .join('');
          previous = mark;
        }
        pick.disabled = busy;
        pick.value = String(to);
      }
      board(cells, actor, to, left, correct, correct ? null : trip?.path);
      const stale = io.valid && !io.valid();
      if (stale) say('Запрос устарел. Закройте окно и сверьте поле.');
      go.disabled = !allowed || busy || stale || !price;
      go.textContent = busy
        ? 'Отправляем…'
        : phone
          ? 'Предложить путь'
          : edge && !retreat.checked
            ? 'К провоцированной атаке'
            : review
              ? 'Подтвердить путь'
              : correct
                ? 'Переставить'
                : live
                  ? 'Переместить на ТВ'
                  : 'Переместить за ширмой';
      choice = { actor, to, correct, dash: dash.checked, escape: retreat.checked, t };
    }
    go.onclick = async () => {
      if (go.disabled || busy) return;
      const draft = choice;
      busy = true;
      draw();
      say();
      try {
        const message = await io.confirm(draft);
        if (!message) return d.close();
        say(message);
      } finally {
        busy = false;
        if (d.open) draw();
      }
    };
    find('[data-cancel-move]').onclick = () => d.close();
    const refresh = () => {
      if (d.open && !busy) draw();
    };
    if (!phone) window.addEventListener('inventory-change', refresh);
    d.onkeydown = (e) => e.stopPropagation();
    d.onclose = () => {
      window.removeEventListener('inventory-change', refresh);
      d.remove();
      io.closed?.(d);
    };
    draw();
    d.showModal();
    return d;
  }
  window.MovePanel = { open };
})();
