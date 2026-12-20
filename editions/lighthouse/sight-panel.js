// A draft belongs to one open book dialog. The read-only phone ruler
// follows the current public frame and never publishes its selections.
(() => {
  const R = window.SightRules,
    V = window.SightView;
  const { esc } = window.AtTable;
  let viewer, mine, display;
  function sync(id, frame) {
    mine = id;
    display = frame?.kind === 'battle' ? frame : null;
    viewer?.refresh(display);
  }
  function open(frame, settings) {
    if (!frame || document.querySelector('dialog.sight[open]')) return;
    const edit = !!settings;
    const d = document.createElement('dialog');
    d.className = 'sight rd-dialog';
    d.setAttribute('aria-labelledby', 'sight-head');
    const actor = (f) => f.pieces.findIndex((p) => p.portrait === mine);
    let from = frame.sight?.ray?.[0] ?? (!edit && actor(frame) >= 0 ? actor(frame) : frame.turn);
    const other = () => frame.pieces.findIndex((p, i) => i !== from && i < 3 !== from < 3);
    let to = frame.sight?.ray?.[1] ?? other(),
      custom = false,
      brush = -1,
      ground = frame.ground ?? R.blank,
      cells = frame.sight?.cells ?? R.blank;
    if (to < 0) to = frame.pieces.findIndex((_, i) => i !== from);
    if (to < 0) return;
    const changes = [];
    const options = Array.from(
      { length: 80 },
      (_, i) => `<option value="${i}">${V.cell(i)}</option>`,
    ).join('');
    const brushes = [
      [-1, 'Цель'],
      [1, '½ · +2'],
      [2, '¾ · +5'],
      [3, 'Полное'],
      [4, 'Стена'],
      [0, 'Ластик'],
      [5, '×2 · Трудная местность'],
    ];
    d.innerHTML = `<header><h2 id="sight-head">${edit ? 'Линия, укрытия и рельеф' : 'Линия видимости'}</h2><button data-sight-close aria-label="Закрыть">×</button></header>
    <div class="sg-layout"><section class="rd-deck">
     <div class="sg-picks"><label>Откуда<select data-sight-from></select></label><label>Цель<select data-sight-to></select></label></div>
     <div data-sight-summary role="status" class="sg-check"></div>
     ${
       edit
         ? `<div class="sg-brushes" role="group" aria-label="Разметка">${brushes.map(([i, t]) => `<button data-brush="${i}">${t}</button>`).join('')}</div>
       <p data-sight-tip></p><div class="sg-picks"><button data-sight-undo>Отменить метку</button><button data-sight-clear>Очистить поле</button></div>
       <label class="sg-checkline"><input type="checkbox" data-sight-share ${frame.sight?.ray ? 'checked' : ''}>Показывать линию между фигурами</label>
       <small>${settings.live ? 'После сохранения разметку увидят игроки и ТВ.' : 'За ширмой · Игроки увидят разметку при показе поля.'}</small>
       <button class="rd-main" data-sight-save>${settings.live ? 'Применить на поле и ТВ' : 'Сохранить за ширмой'}</button>`
         : '<button data-sight-follow hidden>Вернуть линию мастера</button><p>Нажмите номер цели или выберите фигуры. Ваш выбор виден только вам.</p>'
     }
     </section>
     <section class="rd-deck">
       <div class="sg-map"><div class="sg-grid" data-sight-grid></div><div class="sg-trace"></div></div>
       <div data-sight-message role="status"></div>
       ${
         edit
           ? `<details><summary>Отметить клетку по адресу</summary>
          <div class="sg-picks"><label>Клетка<select data-sight-cell>${options}</select></label><button data-sight-place>Поставить</button></div></details>`
           : ''
       }
       <small>Одна клетка — 5 фт, включая диагональ. Фигура на линии даёт +2. Для укрытий берётся наибольший бонус. Полное укрытие и стена закрывают обзор. На стене нельзя стоять. Знак ×2 удваивает стоимость шага.</small>
     </section></div>`;
    document.body.append(d);
    const get = (k) => d.querySelector('[data-sight-' + k + ']');
    const say = (text) => {
      get('message').textContent = text;
    };
    const weather = () =>
      window.WeatherRules.current(
        (edit ? window.BookInventory.state() : window.SheetInventory.current(mine))?.adventure,
      );
    const grid = get('grid');
    const art = document.querySelector('#cast-preview .battle-art');
    if (art) grid.before(art.cloneNode(false));
    const slots = Array.from({ length: 80 }, (_, i) => {
      const b = document.createElement('button');
      b.dataset.sightSquare = i;
      b.tabIndex = i === R.index(frame.pieces[to]) ? 0 : -1;
      b.onclick = () => paint(i);
      b.onkeydown = (e) => {
        const shift = { ArrowUp: -10, ArrowDown: 10, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!shift) return;
        e.preventDefault();
        const j = i + shift;
        if (slots[j] && R.distance(i, j) === 5) {
          b.tabIndex = -1;
          slots[j].tabIndex = 0;
          slots[j].focus();
        }
      };
      grid.append(b);
      return b;
    });
    function update() {
      const f = { ...frame, sight: { cells, ray: [from, to] } };
      const ray = R.trace(f, from, to, weather());
      get('summary').dataset.state = V.blocked(ray) ? 'blocked' : ray.level ? 'caution' : 'clear';
      get('summary').textContent = V.line(ray);
      d.querySelector('.sg-trace').innerHTML = V.layer(null, ray);
      const crossed = new Set(R.walk(ray.a, ray.b));
      for (const [i, b] of slots.entries()) {
        const number = f.pieces.findIndex((p) => R.index(p) === i);
        const level = Number(cells[i]);
        b.dataset.fill = level;
        b.toggleAttribute('data-rough', ground[i] === '1');
        b.dataset.who = number === from ? 'from' : number === to ? 'to' : '';
        b.setAttribute(
          'aria-label',
          V.cell(i) +
            ' · ' +
            V.levels[level] +
            (ground[i] === '1' ? ' · Трудная местность' : '') +
            (number >= 0 ? ' · №' + (number + 1) + ' · ' + f.pieces[number].name : ''),
        );
        b.innerHTML =
          (number >= 0 ? '<b>' + (number + 1) + '</b>' : '') +
          '<small>' +
          (level
            ? V.marks[level]
            : ground[i] === '1'
              ? '×2'
              : number < 0 && !crossed.has(i)
                ? V.cell(i)
                : '') +
          '</small>';
      }
      if (!edit) {
        const published = frame.sight?.ray;
        const different = published && (published[0] !== from || published[1] !== to);
        get('follow').hidden = !different;
        if (published && !different) custom = false;
        return;
      }
      get('undo').disabled = !changes.length;
      get('clear').disabled = cells === R.blank && ground === R.blank;
      get('place').disabled = brush < 0;
      get('place').textContent = brush === 0 ? 'Стереть' : 'Поставить';
      for (const b of d.querySelectorAll('[data-brush]'))
        b.setAttribute('aria-pressed', String(Number(b.dataset.brush) === brush));
      get('tip').textContent =
        brush < 0
          ? 'Нажмите номер цели или выберите тип укрытия.'
          : brush === 5
            ? 'Отметьте трудные клетки. Повторное нажатие снимает ×2.'
            : 'Нажмите нужные клетки · ' + (brush ? V.levels[brush] : 'Стереть метку');
    }
    function choose() {
      for (const [key, n] of [
        ['from', from],
        ['to', to],
      ]) {
        const field = get(key);
        field.innerHTML = frame.pieces
          .map(
            (p, i) =>
              `<option value="${i}" ${key === 'to' && i === from ? 'disabled' : ''}>№${i + 1} · ${esc(p.name)} · ${V.cell(R.index(p))}</option>`,
          )
          .join('');
        field.value = String(n);
      }
      update();
    }
    function paint(i) {
      const who = frame.pieces.findIndex((p) => R.index(p) === i);
      if (edit) get('cell').value = String(i);
      if (brush < 0) {
        if (who >= 0 && who !== from) {
          custom = true;
          to = who;
          choose();
          say('');
        } else
          say(
            V.cell(i) +
              ' · ' +
              V.levels[cells[i]] +
              (ground[i] === '1' ? ' · Трудная местность' : '') +
              ' · До клетки ' +
              R.distance(R.index(frame.pieces[from]), i) +
              ' фт',
          );
        return;
      }
      if (brush === 4 && who >= 0) return say(V.cell(i) + ' · Сначала переместите фигуру');
      if (brush === 5 && cells[i] === '4') return say(V.cell(i) + ' · Сначала уберите стену');
      const replace = (text, k) => text.slice(0, i) + k + text.slice(i + 1);
      const next = brush === 5 ? cells : replace(cells, brush);
      const land =
        brush === 5
          ? replace(ground, ground[i] === '1' ? 0 : 1)
          : brush === 0 || brush === 4
            ? replace(ground, 0)
            : ground;
      if (cells !== next || ground !== land) changes.push({ cells, ground });
      cells = next;
      ground = land;
      say(
        V.cell(i) +
          ' · ' +
          (brush === 5
            ? ground[i] === '1'
              ? 'Трудная местность'
              : 'Обычный шаг'
            : V.levels[brush]),
      );
      update();
    }
    get('from').onchange = (e) => {
      say('');
      custom = true;
      const old = from;
      from = Number(e.target.value);
      if (from === to) to = old;
      choose();
    };
    get('to').onchange = (e) => {
      say('');
      custom = true;
      to = Number(e.target.value);
      update();
    };
    get('close').onclick = () => d.close();
    if (edit) {
      for (const b of d.querySelectorAll('[data-brush]'))
        b.onclick = () => {
          brush = Number(b.dataset.brush);
          say('');
          update();
        };
      get('clear').onclick = () => {
        changes.push({ cells, ground });
        ground = R.blank;
        cells = R.blank;
        say('Метки сняты в черновике');
        update();
      };
      get('undo').onclick = () => {
        ({ cells, ground } = changes.pop() ?? { cells, ground });
        say('Метка отменена');
        update();
      };
      get('place').onclick = () => paint(Number(get('cell').value));
      get('save').onclick = () => {
        const next = { ...frame },
          ray = get('share').checked ? [from, to] : null;
        if (cells !== R.blank || ray) next.sight = { cells, ray };
        else delete next.sight;
        if (ground !== R.blank) next.ground = ground;
        else delete next.ground;
        if (!window.TableData.frame(next) || !settings.commit(next)) {
          say('Поле изменилось. Закройте окно и откройте разметку заново.');
          return;
        }
        d.close();
      };
    } else {
      get('follow').onclick = () => {
        if (!frame.sight?.ray) return;
        [from, to] = frame.sight.ray;
        say('');
        choose();
      };
      viewer = {
        refresh(f) {
          if (!f || f.art !== frame.art || f.pieces.length !== frame.pieces.length || !mine)
            return d.close();
          if (!custom && f.sight?.ray) [from, to] = f.sight.ray;
          say('');
          frame = f;
          cells = f.sight?.cells ?? R.blank;
          ground = f.ground ?? R.blank;
          choose();
        },
      };
    }
    d.onclose = () => {
      if (!edit) viewer = null;
      window.removeEventListener('inventory-change', update);
      d.remove();
    };
    window.addEventListener('inventory-change', update);
    choose();
    d.onkeydown = (e) => e.stopPropagation();
    d.showModal();
  }
  window.SightPanel = { open, sync, inspect: () => open(display) };
})();
