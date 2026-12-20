// The sheet sees only its own claim, unavailable seats and the public display.
(() => {
  const lan = window.TableLAN;
  if (!lan) return;
  const tv = lan.role === 'tv';
  let receive,
    state,
    disconnected,
    view,
    focus,
    chart,
    owner,
    epoch,
    connected = false,
    ended = false,
    ready = false;
  let active = false,
    other = [],
    mine = null,
    selected,
    roll = null,
    asked = false,
    detached = false;
  const find = (s) => document.querySelector(s);
  const slot = () => 'Партия ' + (lan.slot + 1);
  const eligible = () => connected && mine && mine === selected?.() && active;
  const why = () =>
    !connected
      ? ended
        ? 'Стол закрыт. Для входа получите новый код.'
        : 'Связь прервалась. Пытаемся подключиться снова.'
      : !mine || mine !== selected?.()
        ? 'Выберите свободного героя для игры за общим столом.'
        : active
          ? 'Общий бросок увидят на ТВ и на подключённых листах.'
          : 'ТВ мастера отключён. Пока доступен только личный бросок.';
  function rejoin() {
    if (
      window.Satchel.pending().length ||
      window.HeroPaths.drafts.size ||
      window.SheetHealth.dirty()
    )
      return window.AtTable.tell('Перед входом сохраните изменения на листе.');
    location.replace('./');
  }
  function labels() {
    const row = find('[data-sheet-party]');
    if (!row) return;
    row.querySelector('[data-link-help]').textContent = connected
      ? 'Мастер и игрок вместе ведут опыт, уровни, здоровье, состояния, вещи и способности героя. Время игры, погода, сроки заданий, открытые события, казна, открытая карта, решения, последствия, улики, версии, знакомые, обещания, задания и журнал приключений общие. Заметки, личные записи рюкзака и личные броски остаются у вас.'
      : why();
    row.querySelectorAll('[data-hero]').forEach((button) => {
      const key = button.dataset.hero;
      const taken = other.includes(key);
      button.disabled = !connected || taken;
      const mark = button.querySelector('[data-seat]');
      if (mark) mark.textContent = taken ? ' · Занят' : key === mine ? ' · Ваш' : '';
      if (key !== mine) button.removeAttribute('aria-current');
    });
    const exit = row.querySelector('[data-exit]');
    if (exit) {
      exit.hidden = !connected;
      exit.textContent = mine ? 'Освободить место' : 'Выйти из игры';
    }
    const alone = row.querySelector('[data-alone]');
    if (ended) {
      alone.hidden = false;
      alone.textContent = 'Ввести код';
      alone.onclick = rejoin;
    }
  }
  function caption() {
    const f = view?.frame;
    if (!connected) return ended ? 'Стол закрыт · Ввести код' : 'Нет связи · Повторяем';
    if (!mine || mine !== selected?.()) return 'Выбрать героя';
    if (!active) return 'В ожидании ТВ';
    if (!f || f.kind === 'idle') return 'Мастер выбирает кадр';
    if (f.kind === 'battle') return 'Раунд ' + f.round + ' · Ходит ' + f.pieces[f.turn].name;
    return f.title;
  }
  function result() {
    if (!roll) return '';
    const hero = window.LighthouseHeroes[roll.actor]?.name ?? 'Мастер';
    const total = roll.faces.reduce((sum, n) => sum + n, roll.modifier);
    const check =
      window.TableRolls.skills[roll.check] ?? window.TableRolls.abilities[roll.check] ?? 'Бросок';
    return hero + ' · ' + check + ' · ' + total;
  }
  function panel() {
    const { panel: open, esc } = window.AtTable;
    const board = view?.frame;
    const d = open(
      slot(),
      `<div class="lan-view"><button class="paper-action" data-strike-feed aria-haspopup="dialog" hidden></button><p data-public-title>${esc(caption())}</p>
    ${roll ? `<strong>${esc(result())}</strong>` : ''}
    ${board && board.kind !== 'idle' ? `<div id="cast-preview" class="cast-preview">${window.PublicFrames.markup(board)}</div>` : ''}
    <button class="act-strip" data-act-feed aria-haspopup="dialog" hidden></button>
    <button class="paper-action" data-walk-feed aria-haspopup="dialog" hidden></button>
    ${board?.kind === 'battle' && mine ? '<button class="paper-action" data-sight-peek aria-haspopup="dialog">Измерить расстояние и видимость<small></small></button>' : ''}
    ${['battle', 'map'].includes(board?.kind) ? `<weather-link data-kind="${board.kind}"></weather-link><road-link></road-link>` : ''}
    ${board?.kind === 'battle' ? `<ol class="lan-cells">${board.pieces.map((p, i) => `<li ${i === board.turn ? 'aria-current="true"' : ''}>${esc(p.name)} · ${window.PublicFrames.cell(p)}${window.PublicFrames.stance(board, i) ? ' · ' + window.PublicFrames.stance(board, i) : ''}</li>`).join('')}</ol>` : ''}
    ${board?.kind === 'event' ? `<p>${esc(board.text)}</p>` : ''}
    <button class="paper-action" data-feed-chart>Карта мира · Путь команды</button>
    ${active ? '' : `<p>${esc(why())}</p>`}<button class="solid" data-to-sheet>К листу</button>
    </div>`,
    );
    const measure = d.querySelector('[data-sight-peek]');
    if (measure) {
      measure.onclick = window.SightPanel.inspect;
      window.WeatherPanel.showSight();
    }
    window.StrikeSheet.refresh();
    window.ActionSheet.refresh();
    window.MoveSheet.refresh();
    window.MapFocus.display(d.querySelector('.frame-map'), focus);
    window.MapFocus.chart(chart);
    d.querySelector('[data-feed-chart]').onclick = () => window.ChartSheet.open();
    d.querySelector('[data-to-sheet]').onclick = () => d.close();
  }
  function redraw(changed) {
    if (tv) {
      const waiting = find('.frame-idle p');
      if (waiting && !connected)
        waiting.textContent = ended
          ? 'Стол закрыт · Войдите по новому коду'
          : 'Связь прервалась · Ждём мастера';
      const again = find('[data-join-again]');
      if (again) again.hidden = !ended;
      return;
    }
    const feed = find('[data-lan-feed]');
    if (!feed) return;
    const text = roll ? result() : caption();
    if (feed.textContent !== text) feed.textContent = text;
    if (feed.title !== caption()) feed.title = caption();
    labels();
    if (changed && find('#panel[open] .lan-view')) {
      const d = find('#panel');
      const scroll = d.scrollTop;
      const back = document.activeElement?.hasAttribute('data-to-sheet');
      panel();
      d.scrollTop = scroll;
      if (back) find('[data-to-sheet]').focus({ preventScroll: true });
    }
  }
  function update(data) {
    const renewed = !connected || owner !== data.owner;
    const changed = renewed || view?.ticket !== data.view?.ticket;
    const mapChange = changed || JSON.stringify(focus) !== JSON.stringify(data.focus);
    const routeChange = changed || JSON.stringify(chart) !== JSON.stringify(data.chart);
    chart = data.chart;
    const oldResult = roll;
    const oldSeat = mine;
    const oldSeats = other.join();
    const wasActive = active;
    connected = true;
    owner = data.owner;
    view = data.view;
    focus = data.focus;
    if (tv) {
      if (renewed) disconnected();
      if (changed && view) receive(view);
      if (view) receive({ type: 'road', ticket: view.ticket, sign: data.road ?? null });
      if (view) receive({ type: 'weather', ticket: view.ticket, value: data.weather ?? null });
      if (mapChange && focus) receive(focus);
      if (routeChange && chart) receive(chart);
      for (const m of data.messages) receive(m);
    } else {
      if (renewed || epoch !== data.epoch) window.RollLink.disconnected();
      epoch = data.epoch;
      active = data.active;
      other = data.occupied;
      mine = data.hero;
      if (changed || oldSeat !== mine) window.WeatherPanel.battle(mine ? view?.frame : null);
      window.SheetInventory.sync(mine, data.trade);
      window.StrikeSheet.sync(mine, data.trade?.strike);
      window.MoveSheet.sync(mine, view?.frame, data.trade?.walk);
      window.ActionSheet.sync(mine, view?.frame, data.trade?.actions);
      if (changed || oldSeat !== mine) window.SightPanel.sync(mine, mine ? view?.frame : null);
      window.ChartSheet.receive(chart, data.chartVersion, data.suggestion, mine);
      roll = data.visible?.roll ?? null;
      if (renewed || wasActive !== active || oldSeat !== mine) {
        state('online');
        receive({ type: 'display-status', active: !!eligible() });
      }
      for (const m of data.messages) receive(m);
      if (!asked) {
        asked = true;
        if (!mine && !find('#panel[open]')) find('#choose-hero').click();
      }
    }
    if (
      tv ||
      mapChange ||
      (routeChange && view?.frame.kind === 'map') ||
      wasActive !== active ||
      oldResult?.seed !== roll?.seed ||
      oldSeat !== mine ||
      oldSeats !== other.join()
    )
      redraw(true);
  }
  function lost(final) {
    const changed = connected || !ready || ended !== final;
    ready = true;
    connected = active = false;
    if (!tv) {
      window.WeatherPanel.battle(null);
      window.SheetInventory.disconnect(final);
      window.StrikeSheet.lost(final);
      window.SightPanel.sync(null, null);
      window.MoveSheet.sync(null, null, null);
      window.ActionSheet.lost(final);
    }
    ended = final;
    view = focus = roll = chart = null;
    if (changed) {
      disconnected();
      state?.('lost');
      redraw(true);
    }
  }
  function join(role, onmessage, onclose, onstate) {
    receive = onmessage;
    disconnected = onclose;
    state = onstate;
    const button = document.createElement('button');
    if (tv) {
      button.dataset.joinAgain = '';
      button.className = 'plate-button';
      button.hidden = true;
      button.textContent = 'Войти по коду';
      button.onclick = () => location.replace('./');
      document.body.append(button);
    } else {
      button.dataset.lanFeed = '';
      button.className = 'plate-button';
      button.setAttribute('aria-live', 'polite');
      button.textContent = 'Подключение к столу…';
      button.onclick = () => {
        if (ended && !detached) return rejoin();
        if (!mine || mine !== selected?.()) return find('#choose-hero').click();
        panel();
      };
      find('.mast').after(button);
    }
    lan.attach({
      update,
      lost,
      snapshot() {
        const h = selected?.();
        return !tv && h && h === mine ? { hero: h, ...window.SheetInventory.known() } : {};
      },
    });
    return {
      send: (packet) => (tv || (eligible() && packet.roll?.actor === mine)) && lan.send(packet),
      leave() {
        if (!ended) return false;
        detached = true;
        button.remove();
        return true;
      },
    };
  }
  function options(d, onPick) {
    const row = d.querySelector('[data-sheet-party]');
    row.querySelectorAll('[data-hero]').forEach((b) => {
      const seat = document.createElement('b');
      seat.dataset.seat = '';
      b.querySelector('small').append(seat);
      b.onclick = async () => {
        if (row.hasAttribute('aria-busy') || !connected) return;
        row.setAttribute('aria-busy', 'true');
        const hero = b.dataset.hero;
        const reply = await lan.command({
          action: 'pick',
          hero,
        });
        row.removeAttribute('aria-busy');
        if (!reply || reply.error || reply.hero !== hero) {
          window.AtTable.tell(
            reply?.error === 'taken'
              ? 'Героя уже выбрали. Возьмите другого.'
              : 'Связь прервалась. Повторите выбор.',
          );
          return;
        }
        if (row.isConnected && d.open) d.close();
        onPick(hero);
        receive({ type: 'display-status', active: !!eligible() });
        redraw(true);
        lan.refresh();
      };
    });
    const exit = document.createElement('button');
    exit.dataset.exit = '';
    exit.className = 'subtle';
    exit.textContent = 'Освободить место';
    exit.onclick = async () => {
      if (row.hasAttribute('aria-busy')) return;
      if (!(await lan.command({ action: 'leave' }))?.left)
        return window.AtTable.tell('Не удалось выйти. Проверьте связь и повторите.');
      window.AtTable.tell('Вы вышли из игры. Записи остались на листе.');
    };
    row.append(exit);
    labels();
  }
  Object.assign(lan, {
    join,
    options,
    why,
    rejoin,
    bind: (fn) => {
      selected = fn;
    },
    linked: () => !detached,
    ended: () => ended,
    owns: (key) => key === mine,
    occupied: () => !connected || !!mine,
    artwork: (html) =>
      view ? html.replaceAll('src="art/', 'src="shown/' + view.ticket + '/art/') : html,
  });
})();
