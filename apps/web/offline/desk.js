// One DM surface for the running scene, with the same editors as the book.
(() => {
  const { el, esc, icon, panel, read, write } = window.AtTable;
  const project = window.TableProjector;
  const checks = window.TableSceneChecks;
  const heroes = window.LighthouseHeroes;
  const trail = window.TableTrail;
  const L = window.Lantern;
  const slots = window.TableSlots;
  function devices(back) {
    if (window.TableLAN) return window.TableLAN.devices(back);
    const d = panel(
      'Игра по Wi-Fi',
      `<div class="ledger" data-lan-help>
      <h3>На компьютере мастера</h3>
      <p>Скачайте копии текущей партии в «Сохранениях». Закройте лист и ТВ. Распакуйте папку мастера целиком.</p>
      <p>Запустите <b>Start.command</b> на Mac, <b>Start.cmd</b> в Windows или выполните <b>node lighthouse.mjs</b> в папке комплекта. Нужен Node.js 22 или новее.</p>
      <p>Откройте адрес книги из окна запуска. Выберите партию, при необходимости загрузите копию. Нажмите «Стол мастера» → «Устройства» → «Открыть доступ».</p>
      <h3>На телефонах и ТВ</h3>
      <p>В той же домашней сети отсканируйте соответствующий QR-код из книги или введите адрес и шесть цифр. Файлы, открытые с диска, работают отдельно.</p>
      <button class="solid" data-back-desk>Назад</button></div>`,
    );
    d.querySelector('[data-back-desk]').onclick = back;
    d.scrollTop = 0;
  }
  function invite(button) {
    if (window.TableLAN?.active()) {
      button.textContent = 'Подключить игроков';
      button.onclick = () => devices(() => el('panel').close());
      return;
    }
    const state = project.sheet();
    button.textContent =
      state === 'online'
        ? 'К листу · подключён'
        : state === 'waiting'
          ? 'Лист · ждём связи'
          : 'Открыть лист игрока';
    button.onclick = () => {
      el('player-open').click();
      if (project.sheet() === 'closed') {
        const hint = document.querySelector('[data-invite-hint]');
        if (hint) hint.textContent = 'Разрешите всплывающие окна для книги и повторите.';
      }
    };
    const hint = document.querySelector('[data-invite-hint]');
    if (hint)
      hint.textContent =
        state === 'waiting'
          ? 'Если связь не появится, закройте окно листа и откройте его из книги ещё раз.'
          : '';
  }
  window.addEventListener('table-connection', () => {
    const button = document.querySelector('[data-player]');
    if (button) invite(button);
    document.querySelector('[data-parties]')?.dispatchEvent(new Event('refresh'));
  });

  function welcome(read) {
    const d = panel(
      'Партия №' + (slots.id + 1) + ' готова',
      `<section class="party-start welcome">
      <div class="start-crew">${['finn', 'tess', 'asya'].map((k) => `<img alt="" src="art/portrait-${k}.webp">`).join('')}</div>
      <h3>${esc(slots.name())}</h3>
      <p><b>За одним компьютером</b> откройте общий лист, выберите героя и передавайте ход друг другу. На ТВ попадут только броски, которые вы решите показать.</p>
      <button class="subtle" data-player></button><p data-invite-hint role="status"></p>
      <button class="subtle" data-devices>Устройства · Игра по Wi-Fi</button>
      <p><b>Без сети на телефонах</b> игроки открывают <b>player.html</b> из распакованного lighthouse-player.zip. В «Выбрать героя» укажите партию №${slots.id + 1}.</p>
      <p>Листы с диска работают отдельно. Договоритесь о героях и называйте результаты вслух.</p>
      <button class="solid" data-begin>${icon('quill')} Читать первую сцену</button>
    </section>`,
    );
    d.scrollTop = 0;
    invite(d.querySelector('[data-player]'));
    d.querySelector('[data-devices]').onclick = () => devices(() => welcome(read));
    d.querySelector('[data-begin]').onclick = read;
  }

  function crew(group) {
    const data = window.TableWorld.current();
    const actors = group?.actors ?? Object.entries(heroes).map(([id, h]) => ({ id, ...h }));
    const order = group?.order ?? actors.map((_, i) => i);
    return order
      .map((index) => {
        const actor = actors[index];
        const hero = heroes[actor.id];
        const hp = hero ? '' : window.EncounterHealth.value(group.id, actor) + ' / ' + actor.hp;
        const portrait =
          window.Lighthouse.people[actor.id]?.portrait ?? window.Lighthouse.opponents[actor.id];
        const timed = group
          ? window.RoundNotes.active(group.id, group.frame, actor.id).map((r) => r.text)
          : [];
        const status = [group?.states[index], data.party[actor.id]?.state, ...timed]
          .filter(Boolean)
          .join(' · ');
        return `<div class="crew-member" ${hero ? `data-life-key="${actor.id}"` : ''}><img alt="" src="art/portrait-${portrait}.webp"><div>
        <b>${group?.frame.turn === index ? '◆ ' : ''}${esc(actor.name)}${hero ? '<span data-hero-level></span>' : ''}</b>
        <small>КЗ <span data-hero-ac>${actor.ac}</span> · Здоровье ${hero ? `<button data-life-open data-live-hero="${actor.id}" aria-haspopup="dialog"></button>` : hp}</small>
        ${hero ? '<button class="paper-action" data-hero-gear aria-haspopup="dialog"></button>' : ''}
        ${hero ? '<strong data-life-tags hidden></strong>' : ''}
        ${status ? `<strong>Пометка мастера · ${esc(status)}</strong>` : ''}</div></div>`;
      })
      .join('');
  }
  function open(state, book, go, mode = 'table', selected, partner) {
    if (mode === 'quests' && selected?.clock) mode = 'calendar';
    const f = state.page;
    const { page, moment, chapter } = f;
    const modes = {
      table: 'Сейчас',
      calendar: 'Время и события',
      quests: 'Задания и журнал',
      decisions: 'Решения и последствия',
      chart: 'Карта мира',
      contacts: 'Знакомые и обещания',
      clues: 'Улики и тайны',
      ...(chapter.number >= 9 ? { council: 'Совет' } : {}),
      heroes: 'Герои',
      growth: 'Опыт и уровни',
      life: 'Здоровье',
      powers: 'Способности и отдых',
      inventory: 'Рюкзаки и казна',
      evening: 'Вечера и дела',
      story: 'Связи сюжета',
      voyage: 'Путь и команда',
      find: 'Поиск',
    };
    const dialog = panel(
      'Стол мастера · ' + window.TableSlots.label(),
      `<div class="ledger desk-board">
      <nav aria-label="Стол мастера" class="ledger-tools"><button class="solid" data-start>Новая партия</button><button data-devices>Устройства</button>${Object.entries(
        modes,
      )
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
    dialog.querySelector('[data-devices]').onclick = () => devices(back);
    dialog.querySelector('[data-start]').onclick = () => book.backup(back, false, true);
    dialog.querySelector('[data-history]').onclick = () => book.backup(back);
    if (mode === 'decisions') return window.DecisionBook.mount(area, f, selected);
    area.addEventListener('click', (e) => {
      const source = e.target.closest('[data-d-scene]');
      if (source) window.DecisionBook.open(source.dataset.dScene);
    });
    if (mode === 'clues') return window.ClueBook.mount(area, f, selected);
    if (mode === 'contacts') return window.ContactBook.mount(area, f, selected);
    if (mode === 'chart') return window.ChartBook.mount(area, f, () => book.cast('map'));
    if (mode === 'calendar') return window.QuestBook.mount(area, selected, true);
    if (mode === 'quests') return window.QuestBook.mount(area, selected);
    if (mode === 'heroes')
      return window.PathView.mount(area, f.index, selected, partner, (who) =>
        open(state, book, go, 'growth', who),
      );
    if (mode === 'council')
      return window.CouncilView.mount(area, f, visit, (id) => launch(() => book.cast('event', id)));
    if (mode === 'voyage') return window.TableVoyage.mount(area, f, visit);
    if (mode === 'find')
      return window.TableCatalog.mount(area, f, (index, section) => {
        go(index);
        book.open(section);
      });
    if (mode === 'growth')
      return window.GrowthView.mount(area, selected ?? 'finn', {
        dm: true,
        shared: !!window.TableLAN,
        ready: () => true,
        visit: (target, who) =>
          open(state, book, go, target === 'powers' ? 'powers' : 'heroes', who),
        read() {
          const data = window.BookInventory.state();
          if (!data) return null;
          const life = { ...data.life };
          for (const id of window.GrowthRules.ids) life[id] ??= window.BookLife.seed(id);
          return { ...data, life };
        },
        async send(id, change) {
          const err = await window.BookInventory.commit(id, change);
          if (!err) window.TableLAN?.refresh();
          return err;
        },
      });
    if (mode === 'life') return window.BookLife.mount(area);
    if (mode === 'powers') return window.BookPowers.mount(area, selected);
    if (mode === 'inventory') return window.BookInventory.mount(area);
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
        <button class="subtle" data-quick>Быстрое ведение</button>
        <button class="subtle" data-guide>За ширмой</button>
        ${check ? ' <button class="subtle" data-check>Проверка</button>' : ''}
        <button class="subtle" data-desk-dice>${icon('dice')} Кубики</button>
        <button class="subtle" data-fight>${icon('grid')} Бой</button>
        <button class="subtle" data-screen>${icon('monitor')} ТВ</button>
        <button class="subtle" data-player>Лист игрока</button>
      </div>
      <details class="desk-help" ${read('desk-intro') ? '' : 'open'}><summary>Как начать · Клавиша M открывает стол</summary>
        <p>Прочитайте вступление и дайте команде выбрать действие. В «За ширмой» есть варианты и подсказки на случай неудачи. Для показа выберите ТВ и подтвердите кадр. Для новой игры нажмите «Новая партия» или клавишу N на сцене. На телефоне в меню выбора героя укажите тот же номер.</p>
        <p>Проверка сравнит результат со сложностью только в книге. Запишите решение и отметьте последствие в «Связях сюжета». Перед перерывом сохраните итог вечера.</p>
        <button class="subtle" data-tutorial>Пробная партия · 6 шагов</button> <button class="paper-action" data-got-it>Понятно, свернуть</button></details>
      <button class="cal-strip" data-book-time aria-haspopup="dialog" aria-label="Время и события"></button>
      <weather-link></weather-link><camp-link></camp-link><road-link></road-link><loot-link></loot-link><div class="bag-services"><market-link></market-link><craft-link></craft-link></div><gear-link></gear-link>
      <button class="paper-action" data-q-quick hidden></button>
      <button class="paper-action" data-contact-quick hidden></button>
      <button class="paper-action" data-clue-quick hidden></button>
      <div data-living></div>
      <div class="desk-grid">
      <section><h3>Запись мастера · только вам</h3>
        <div data-result></div>
        <form data-decision><label>Решение и последствия<textarea name="decision" rows="4" maxlength="4000"></textarea></label>
        <button class="paper-action" type="submit">Сохранить запись</button><span class="save-status" role="status"></span></form>
        ${window.DecisionBook.button(f.index)}
        <button class="paper-action" data-journal>Журнал мастера</button>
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
        <p>Нажмите здоровье героя для урона, лечения и состояний. ${window.TableLAN?.active() ? 'Лист обновляется по Wi-Fi.' : 'Листы с диска ведутся отдельно.'}</p>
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
    find('[data-quick]').onclick = () => launch(() => book.open('quick'));
    find('[data-guide]').onclick = () => launch(() => book.open('guide'));
    if (check) find('[data-check]').onclick = () => test();
    find('[data-desk-dice]').onclick = () =>
      launch(() => window.TableRolls.composer({ actor: 'dm', publish: project.publish }));
    invite(find('[data-player]'));
    window.BookLife.refresh();
    window.TableLAN?.refreshDesk();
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
    find('[data-book-time]').onclick = () => window.QuestBook.calendar();
    find('[data-q-quick]').onclick = () => window.QuestBook.open();
    window.QuestBook.summary();
    window.ContactBook.quick(f.person?.key);
    find('[data-clue-quick]').onclick = () => window.ClueBook.open();
    window.ClueBook.refresh(area);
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
  window.TableDesk = { open, welcome };
})();
