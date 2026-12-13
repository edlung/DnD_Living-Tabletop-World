// One DM surface for the running scene, with the same editors as the book.
(() => {
  const { el, esc, icon, panel, read, write } = window.AtTable;
  const project = window.TableProjector;
  const checks = window.TableSceneChecks;
  const heroes = window.LighthouseHeroes;
  const trail = window.TableTrail;
  const L = window.Lantern;
  function crew(group) {
    const data = window.TableWorld.current();
    const actors = group?.actors ?? Object.entries(heroes).map(([id, h]) => ({ id, ...h }));
    const order = group?.order ?? actors.map((_, i) => i);
    return order
      .map((index) => {
        const actor = actors[index];
        const hero = heroes[actor.id];
        const hp = hero
          ? (data.party[actor.id]?.hp ?? '—') + ' / ' + hero.hp
          : window.EncounterHealth.value(group.id, actor) + ' / ' + actor.hp;
        const portrait =
          window.Lighthouse.people[actor.id]?.portrait ?? window.Lighthouse.opponents[actor.id];
        const timed = group
          ? window.RoundNotes.active(group.id, group.frame, actor.id).map((r) => r.text)
          : [];
        const status = [group?.states[index], data.party[actor.id]?.state, ...timed]
          .filter(Boolean)
          .join(' · ');
        return `<div class="crew-member"><img alt="" src="art/portrait-${portrait}.webp"><div>
        <b>${group?.frame.turn === index ? '◆ ' : ''}${esc(actor.name)}</b>
        <small>КЗ ${actor.ac} · Здоровье ${hp}</small>
        ${status ? `<strong>${esc(status)}</strong>` : ''}</div></div>`;
      })
      .join('');
  }
  function open(state, book, go, mode = 'table', selected, partner) {
    const f = state.page;
    const { page, moment, chapter } = f;
    const modes = {
      table: 'Сейчас',
      ...(chapter.number >= 9 ? { council: 'Совет' } : {}),
      heroes: 'Герои',
      evening: 'Вечера и дела',
      story: 'Связи сюжета',
      voyage: 'Путь и команда',
      find: 'Поиск',
    };
    const dialog = panel(
      'Стол мастера' + (window.TableSlots.id ? ' · ' + window.TableSlots.name() : ''),
      `<div class="ledger desk-board">
      <nav aria-label="Стол мастера" class="ledger-tools">${Object.entries(modes)
        .map(
          ([key, title]) =>
            `<button data-mode="${key}" aria-pressed="${mode === key}">${title}</button>`,
        )
        .join('')}
      <button data-history>Сохранения</button></nav>
      <div data-desk></div></div>`,
    );
    const area = dialog.querySelector('[data-desk]');
    const find = (s) => area.querySelector(s);
    const back = () => open(state, book, go, mode);
    const visit = (n) => {
      dialog.close();
      go(n);
    };
    dialog.scrollTop = 0;
    dialog
      .querySelectorAll('[data-mode]')
      .forEach((b) => (b.onclick = () => open(state, book, go, b.dataset.mode)));
    dialog.querySelector('[data-history]').onclick = () => book.backup(back);
    if (mode === 'heroes') return window.PathView.mount(area, f.index, selected, partner);
    if (mode === 'council')
      return window.CouncilView.mount(area, f, visit, (id) => launch(() => book.cast('event', id)));
    if (mode === 'voyage') return window.TableVoyage.mount(area, f, visit);
    if (mode === 'find')
      return window.TableCatalog.mount(area, f, (index, section) => {
        go(index);
        book.open(section);
      });
    if (mode !== 'table') return trail.mount(area, f, mode, visit);
    const group = project.roster(moment.fight ?? chapter.encounters[0]);
    const night = trail.latest();
    const tasks = trail.todo();
    const check = page.check.options.length || page.manualDcs.length;
    area.innerHTML = `<header class="desk-banner">
      <img src="art/${f.page.illustration}.webp" alt=""><div><span class="fine">${f.number} · ${esc(f.location)} · Сцена ${f.n + 1}</span>
      <h3>${esc(page.title)}</h3><p>${esc(moment.prompt)}</p></div></header>
      <div class="ledger-tools desk-primary">
        <button class="solid" data-read>${icon('quill')} Читать</button>
        <button class="subtle" data-guide>За ширмой</button>
        ${check ? ' <button class="subtle" data-check>Проверка</button>' : ''}
        <button class="subtle" data-desk-dice>${icon('dice')} Кубики</button>
        <button class="subtle" data-fight>${icon('grid')} Бой</button>
        <button class="subtle" data-screen>${icon('monitor')} ТВ</button>
        <button class="subtle" data-player>Лист игрока</button>
      </div>
      <details class="desk-help" ${read('desk-intro') ? '' : 'open'}><summary>Как начать · Клавиша M открывает стол</summary>
        <p>Прочитайте вступление и дайте команде выбрать действие. В «За ширмой» есть варианты и подсказки на случай неудачи. Для показа выберите ТВ и подтвердите кадр. Лист игрока открывается отдельно.</p>
        <p>Проверка сравнит результат со сложностью только в книге. Запишите решение и отметьте последствие в «Связях сюжета». Перед перерывом сохраните итог вечера.</p>
        <button class="subtle" data-tutorial>Пробная партия · 6 шагов</button> <button class="paper-action" data-got-it>Понятно, свернуть</button></details>
      <div data-living></div>
      <div class="desk-grid">
      <section><h3>Решение команды</h3>
        <div data-result></div>
        <form data-decision><label>Решение и последствия<textarea name="decision" rows="4" maxlength="4000"></textarea></label>
        <button class="paper-action" type="submit">Сохранить запись</button><span class="save-status" role="status"></span></form>
        <button class="paper-action" data-journal>Все решения</button>
        <button class="paper-action" data-undo-last></button>
        ${night ? `<article><h3>Прошлый вечер</h3><p>${esc(night.summary)}</p><button class="paper-action" data-continue>Продолжить · ${esc(L.pages[night.scene].page.title)}</button></article>` : ''}
        ${tasks.length ? `<article><h3>Открытые дела · ${tasks.length}</h3><p>${esc(tasks[0].text)}</p><button class="paper-action" data-todo>К списку дел</button></article>` : ''}
        <article><h3>Общие броски</h3>
        <p>Для сверки доступны подходящие броски с листа в этой сцене в течение двух минут.</p>
        <div data-desk-rolls></div></article>
      </section>
      <section><h3>${group ? esc(group.frame.title) : 'Экипаж'}</h3>
        ${group ? `<p>Раунд ${group.frame.round} · Сейчас ходит ${esc(group.frame.pieces[group.frame.turn].name)}</p>` : ''}
        ${crew(group)}
        <p>Здоровье со слов игроков. Меняется на их листах.</p>
        <button class="paper-action" data-sync-heroes>Сверить с командой</button>
        ${window.TableCatalog.pace(f)}
        <details data-ambience></details>
        <article><h3 data-broadcast></h3>
        <div class="ledger-tools"><button class="paper-action" data-map>Карта</button>
        <button class="paper-action" data-event>Событие</button>
        <button class="paper-action" data-pause>Перерыв и финал</button><button class="paper-action" data-hide>Скрыть показ</button>
        <button class="paper-action" data-sound></button></div></article>
      </section></div>`;
    function status() {
      find('[data-broadcast]').textContent = el('tv-status').textContent || 'ТВ закрыт';
      find('[data-hide]').hidden = !project.active();
      find('[data-sound]').textContent = L.sound() ? 'Выключить звук' : 'Включить звук';
    }
    function undo() {
      const b = find('[data-undo-last]');
      const last = window.TableVault.latest();
      b.hidden = !last;
      b.textContent = 'Отменить последнее · ' + last;
    }
    // A throw outlives the dialog. Return after it finishes, unless the DM left this page.
    function launch(tool) {
      tool();
      if (area.isConnected) return;
      function resume() {
        if (state.page !== f) return;
        if (dialog.open && dialog.querySelector('.reading')) wait();
        else if (!dialog.open) back();
      }
      function wait() {
        dialog.addEventListener(
          'close',
          () => {
            if (el('throw').hidden) resume();
            else el('throw').addEventListener('throw-end', resume, { once: true });
          },
          { once: true },
        );
      }
      wait();
    }
    const test = (item) => launch(() => checks.open(page, project.publish, item));
    function history() {
      const log = find('[data-desk-rolls]');
      const options = checks.available(page);
      log.replaceChildren();
      if (!checks.history.length) log.textContent = 'Здесь появятся результаты после показа на ТВ.';
      checks.history.forEach(({ item, label }) => {
        const eligible = options.includes(item);
        const row = document.createElement(eligible ? 'button' : 'p');
        row.textContent = label + (eligible ? ' · Сверить' : '');
        if (eligible) {
          row.className = 'paper-action';
          row.onclick = () => test(item);
        }
        log.append(row);
      });
    }
    find('[data-desk-rolls]').addEventListener('shared-check', history);
    find('[data-broadcast]').addEventListener('tv-change', status);
    find('[data-read]').onclick = () => launch(() => book.open());
    find('[data-guide]').onclick = () => launch(() => book.open('guide'));
    if (check) find('[data-check]').onclick = () => test();
    find('[data-desk-dice]').onclick = () =>
      launch(() => window.TableRolls.composer({ actor: 'dm', publish: project.publish }));
    find('[data-player]').onclick = () => el('player-open').click();
    find('[data-fight]').onclick = () =>
      launch(() => book.cast('battle', group?.id ?? moment.fight));
    find('[data-screen]').onclick = () => launch(() => book.cast());
    find('[data-map]').onclick = () => launch(() => book.cast('map'));
    find('[data-pause]').onclick = () => launch(() => book.cast('interlude'));
    find('[data-event]').onclick = () => launch(() => book.cast('event'));
    find('[data-hide]').onclick = () => {
      project.hide();
      status();
    };
    find('[data-sound]').onclick = () => {
      L.audio();
      find('[data-ambience]').onsync();
      status();
    };
    find('[data-tutorial]').onclick = () => window.TableRehearsal.open(true, back);
    find('[data-got-it]').onclick = () => {
      find('.desk-help').open = false;
      write('desk-intro', true);
    };
    find('[data-journal]').onclick = () => launch(book.journal);
    find('[data-undo-last]').onclick = () => book.backup(back, true);
    if (tasks.length) find('[data-todo]').onclick = () => open(state, book, go, 'evening');
    if (night) find('[data-continue]').onclick = () => visit(night.scene);
    find('[data-sync-heroes]').onclick = () => open(state, book, go, 'voyage');
    window.LivingScenes.mount(find('[data-living]'), f, undo);
    find('[data-living]').addEventListener('click', (e) => {
      const move = e.target.closest('[data-move]');
      if (move)
        return open(state, book, go, 'heroes', move.dataset.actorPath, move.dataset.partner);
      const b = e.target.closest('[data-follow]');
      if (b) open(state, book, go, 'heroes', b.dataset.follow);
    });
    window.TableAmbience.mount(find('[data-ambience]'), chapter.place);
    book.bindDecision(area, page, undo);
    const result = find('[data-result]');
    result.className = 'guide-tools';
    checks.render(area, page);
    result.hidden = true;
    history();
    status();
    undo();
  }
  window.TableDesk = { open };
})();
