// Private controls beside the battle. The roster never becomes part of the frame.
(() => {
  const { el, esc, icon, tell } = window.AtTable;
  const { fights } = window.Lighthouse;
  const health = window.EncounterHealth;
  const hero = (actor) => Object.hasOwn(window.LighthouseHeroes, actor.id);

  // The same rollback plan as a restore. Discard undo and draft data only
  // after the positions, queue, timers and private hit points all committed.
  function restart(id, frame, live) {
    const { Initiative, RoundNotes, TableSlots } = window;
    try {
      const plan = [[sessionStorage, TableSlots.battle(id), frame]];
      plan.push(...window.StrikeJournal.restart(id));
      if (live) plan.push([sessionStorage, TableSlots.scope('ltw:offline:projected'), frame]);
      for (const part of [
        Initiative.extension,
        RoundNotes.extension,
        window.MoveLedger.extension,
        window.ActionLedger.extension,
        health,
      ]) {
        const data = part.snapshot();
        if (data && !part.valid(data)) throw new Error('Invalid encounter');
        const rest = Object.fromEntries(Object.entries(data ?? {}).filter(([k]) => k !== id));
        plan.push(part.entry(Object.keys(rest).length ? rest : null));
      }
      const inv = window.BookInventory.state();
      if (!inv) throw new Error('inventory');
      if (
        window.PulseBook.restart(inv.charms, id) ||
        inv.charms?.rows.some((t) => fights[id].actors.slice(3).some((a) => a.id === t.to))
      ) {
        for (const t of [...inv.charms.rows])
          if (fights[id].actors.slice(3).some((a) => a.id === t.to))
            window.CharmState.clear(inv, t, 'reset');
        inv.seq++;
        if (!window.BookInventory.extension.valid(inv)) throw new Error('charms');
        plan.push(window.BookInventory.extension.entry(inv));
      }
      window.TableBackup.apply(plan);
    } catch (error) {
      tell(
        error.message === 'rollback'
          ? 'Сбой возврата. Проверьте сохранения боя до продолжения.'
          : 'Не удалось сохранить начало боя. Прежний бой оставлен.',
      );
      return false;
    }
    for (const part of [Initiative, RoundNotes, health]) part.forget(id);
    window.StrikeBook.withdraw();
    tell('');
    return true;
  }

  // Keep the native panel (and the book behind it) mounted across a roll.
  // Its other children become inert while the ordinary result is visible.
  function dicePanel(title, body) {
    const dialog = document.createElement('dialog');
    dialog.className = 'combat-dice';
    dialog.setAttribute('aria-labelledby', 'combat-dice-title');
    dialog.innerHTML = `<header class="panel-head"><h2 id="combat-dice-title">${esc(title)}</h2>
      <button class="icon-button" aria-label="Закрыть кубики">${icon('close')}</button></header>
      <div class="panel-body">${body}<p class="panel-feedback" role="status"></p></div>`;
    const tray = el('throw');
    const home = tray.parentNode;
    const next = tray.nextSibling;
    el('panel').append(tray);
    const restore = () => home.insertBefore(tray, next);
    document.body.append(dialog);
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.remove();
      if (tray.hidden) restore();
      else tray.addEventListener('throw-end', restore, { once: true });
    };
    dialog.showModal();
    return dialog;
  }
  function roll(actor) {
    const damage = actor?.damage;
    window.TableRolls.composer({
      actor: 'dm',
      publish: window.TableProjector.publish,
      render: dicePanel,
      title: damage ? 'Урон · ' + actor.name : '',
      sides: damage?.sides,
      count: damage?.count,
      modifier: damage
        ? damage.bonus + window.CharmState.mods(window.BookInventory.state(), actor.id).damage
        : undefined,
    });
  }

  function jump(dialog, target, field) {
    const details = dialog.querySelector(target + ' details');
    details.open = true;
    const focus = details.querySelector(field);
    focus.focus({ preventScroll: true });
    focus.scrollIntoView({ block: 'center' });
  }
  function pieceButton(button, frame, i, move) {
    const p = frame.pieces[i];
    const label = `Переместить · №${i + 1} · ${p.name} · ${window.PublicFrames.cell(p)}`;
    button.setAttribute('aria-label', label);
    if (button.classList.contains('battle-token')) {
      button.tabIndex = 0;
      button.setAttribute('role', 'button');
      button.title = label;
      button.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!e.repeat) button.click();
        }
      };
    }
    button.onclick = () => move(i);
  }
  function connect(dialog, move, update, recheck) {
    const find = (s) => dialog.querySelector(s);
    const roster = find('[data-roster]');
    const setup = find('.cast-setup');
    const kinds = find('.cast-kinds');
    const area = find('.panel-body');
    const dice = find('[data-fight-dice]');
    const back = find('[data-to-field]');
    const showBack = () => {
      back.hidden = roster.hidden || area.scrollTop < 100;
    };
    area.addEventListener('scroll', showBack);
    back.onclick = () => {
      area.scrollTop = 0;
      find('[data-turn]').focus({ preventScroll: true });
    };
    dice.onclick = () => roll();
    let refresh;
    dialog.addEventListener('close', () => window.StrikeBook.dismiss(dialog), { once: true });
    function show(id, frame, live) {
      const running = !!id;
      window.StrikeBook.focus(dialog, id, frame, live);
      window.MoveBook.focus(dialog, id, frame, live);
      window.WeatherPanel.battle(running ? frame : null);
      const weather = find('.cast-stage weather-link');
      if (!running) weather?.remove();
      else if (!weather)
        find('.queue-actions').insertAdjacentHTML(
          'afterend',
          '<weather-link data-kind="battle"></weather-link>',
        );
      const behind = find('[data-private-now]');
      behind.hidden = !running || live;
      behind.textContent = behind.hidden
        ? ''
        : `За ширмой · Раунд ${frame.round} · Ходит ${frame.pieces[frame.turn].name}`;
      const project = find('[data-project]');
      if (!behind.hidden) dice.after(project);
      else if (project.previousElementSibling) find('.cast-actions').prepend(project);
      area.classList.toggle('fighting', running);
      area.classList.toggle('private-fight', running && !live);
      roster.hidden = find('.queue-actions').hidden = dice.hidden = !running;
      showBack();
      if (!running) {
        if (!setup.contains(kinds)) setup.prepend(kinds);
        window.ActionBook.focus(dialog, null);
        roster.replaceChildren();
        refresh = null;
        return;
      }
      if (setup.contains(kinds)) setup.before(kinds);
      const { actors } = fights[id];
      const actor = actors[frame.turn];
      const action = actor.action
        ? `<div class="combat-action"><span>${esc(actor.action)}</span>
        ${actor.damage ? '<button class="paper-action" data-hit>Бросить урон</button>' : ''}</div>`
        : '';
      roster.innerHTML = `<div class="combat-title"><strong>Очередь · Раунд ${frame.round}</strong><button data-strike-open aria-live="polite" aria-haspopup="dialog">Атака</button><span>${icon('lock')} Мастеру</span></div>
        <button class="act-strip" data-act-desk aria-haspopup="dialog"></button>
        <div data-combat-summary role="status"></div>
        <div data-combat-warning role="alert" hidden></div>
        <div class="combat-row combat-labels"><span>Фигура и клетка</span><span>Защита</span><span>Здоровье</span></div>
        <ol class="combat-rows" aria-label="Порядок ходов"></ol>
        ${action}
        <road-link mode="active"></road-link><div class="combat-tools">
          <button class="paper-action" data-sight-open aria-haspopup="dialog">Линия, укрытия и рельеф</button>
          <button class="paper-action" data-edit-queue>Очередь и пометки</button>
          <button class="paper-action" data-edit-timer>Напоминания</button>
          <button class="paper-action" data-fight-powers aria-haspopup="dialog">Способности</button>
          <button class="paper-action" data-save-battle>Сохранения</button>
          <button class="paper-action" data-loot-open aria-haspopup="dialog">Добыча после боя</button>
        </div>`;
      window.ActionBook.focus(dialog, id, frame, live, recheck, update);
      window.StrikeDesk.bind(find('[data-strike-open]'));
      const sight = find('[data-sight-open]');
      sight.onclick = () =>
        window.SightPanel.open(frame, {
          live,
          commit: (next) => sight.isConnected && dialog.open && update(next, 'Линия и укрытия'),
        });
      find('[data-edit-queue]').onclick = () =>
        jump(dialog, '[data-order]', `[data-state="${frame.turn}"]`);
      find('[data-fight-powers]').onclick = () => {
        const who = actors[frame.turn];
        window.BookPowers.fight(hero(who) ? who.id : undefined);
      };
      find('[data-loot-open]').onclick = () => window.LootPanel.open('После боя');
      find('[data-save-battle]').onclick = () => window.bookBackup.fromFight(id);
      find('[data-edit-timer]').onclick = () => jump(dialog, '[data-effects]', '[name=effect]');
      if (actor.damage && actor.action) find('[data-hit]').onclick = () => roll(actor);
      const tokens = dialog.querySelectorAll('#cast-preview .battle-token');
      tokens.forEach((t, i) => pieceButton(t, frame, i, move));
      const list = find('.combat-rows');
      const rows = actors.map((a, i) => {
        const row = document.createElement('li');
        row.className = 'combat-row';
        row.dataset.combatant = i;
        if (hero(a)) row.dataset.lifeKey = a.id;
        if (i === frame.turn) row.setAttribute('aria-current', 'step');
        row.innerHTML = `<button data-piece="${i}" aria-haspopup="dialog"><b>${i + 1}</b>
          <span>${esc(a.name)}<small></small></span></button>
          ${hero(a) ? `<button data-fight-gear="${a.id}" aria-haspopup="dialog" title="Оружие и защита · ${esc(a.name)}"><span data-hero-ac>${a.ac}</span> ${icon('swords')}</button>` : `<span data-hero-ac>${a.ac}</span>`}
          ${
            hero(a)
              ? `<button data-life-open data-remote-hp="${a.id}" aria-haspopup="dialog"></button><div class="combat-note" data-life-tags hidden></div>`
              : `<button data-vitals="${i}" aria-haspopup="dialog"></button>
          <button data-revert-hp="${i}" hidden></button>`
          }
          <div class="combat-note" data-fight-note hidden></div>`;
        pieceButton(row.querySelector('[data-piece]'), frame, i, move);
        if (hero(a))
          row.querySelector('[data-fight-gear]').onclick = () =>
            window.GearPanel.open({ by: a.id, stats: true });
        if (!hero(a)) {
          const info = find(`[data-npc="${a.id}"]`);
          const edit = row.querySelector('[data-vitals]');
          edit.onclick = () => {
            edit.focus({ preventScroll: true });
            info.querySelector('[data-change-health]').click();
          };
          row.querySelector('[data-revert-hp]').onclick = () => {
            edit.focus({ preventScroll: true });
            info.querySelector('[data-undo-health]').click();
          };
        }
        list.append(row);
        return row;
      });
      window.BookLife.refresh();
      window.TableLAN?.refreshDesk();

      refresh = () => {
        if (frame.grip && !window.EncounterHealth.dirty()) {
          const freed = window.GripBook.clean(id, frame);
          if (
            freed !== frame &&
            update(freed, 'Освобождение от захвата', { effect: { entries: [] } })
          )
            return;
        }
        const { order, states } = window.Initiative.group(id);
        const next = window.Initiative.step(id, frame, 1);
        const timers = window.RoundNotes;
        const expired = timers.expired(id, frame);
        const party = window.TableWorld.current().party;
        const warning = find('[data-health-warning]');
        const alert = find('[data-combat-warning]');
        alert.hidden = warning.hidden;
        alert.textContent = warning.textContent;
        if (!warning.hidden && !find('[data-retry-health]').hidden) {
          const retry = document.createElement('button');
          retry.textContent = 'Повторить сохранение';
          retry.onclick = () => find('[data-retry-health]').click();
          alert.append(retry);
        }
        const summary = find('[data-combat-summary]');
        summary.textContent = `Ходит ${actor.name} · Далее ${actors[next.turn].name}${next.round > frame.round ? ' (раунд ' + next.round + ')' : ''}`;
        summary.classList.toggle('urgent', !!expired.length);
        if (expired.length)
          summary.textContent +=
            ' · Истекло · ' +
            expired
              .slice(0, 2)
              .map((r) => actors.find((a) => a.id === r.actor).name + ' — ' + r.text)
              .join(', ') +
            (expired.length > 2 ? ' и ещё ' + (expired.length - 2) : '');
        const inventory = window.BookInventory.state(),
          actions = window.ActionLedger.snapshot();
        for (const [position, i] of order.entries()) {
          const a = actors[i],
            row = rows[i];
          if (list.children[position] !== row) list.insertBefore(row, list.children[position]);
          const tag =
            i === frame.turn
              ? 'Ходит · '
              : i === next.turn
                ? next.round > frame.round
                  ? 'Далее в раунде ' + next.round + ' · '
                  : 'Далее · '
                : '';
          const cell = row.querySelector('small');
          cell.textContent = tag + window.PublicFrames.cell(frame.pieces[i]);
          if (i === frame.turn)
            cell.insertAdjacentHTML('beforeend', ' · <span data-walk-left></span>');
          const budget = window.ActionLedger.info(id, frame, i, inventory, actions);
          const mark = [
            a.id === 'asya' ? window.SpellRules.summary(inventory?.powers?.asya?.magic?.focus) : '',
            a.id === 'asya' ? window.SpellRules.notice(inventory?.powers?.asya?.magic) : '',
            ...window.CharmState.list(inventory, a.id).map(
              (t) => t.name + ' · ' + window.PulseView.label(t) + ' · ' + t.left + ' р.',
            ),
            window.PublicFrames.stance(frame, i),
            window.TacticRules.summary(budget),
          ]
            .filter(Boolean)
            .join(' · ');
          if (mark) cell.append(' · ' + mark);
          if (budget.reaction === 0) {
            cell.insertAdjacentHTML('beforeend', ' · <span class="act-unready">Реакция 0</span>');
          }
          const notes = [
            states[i],
            party[a.id]?.state,
            ...timers
              .active(id, frame, a.id)
              .map((r) => r.text + ' · Осталось раундов · ' + timers.remaining(r, frame.round)),
          ].filter(Boolean);
          const note = row.querySelector('[data-fight-note]');
          note.hidden = !notes.length;
          note.textContent = (notes.length ? 'Мастеру · ' : '') + notes.slice(0, 3).join(' · ');
          if (notes.length > 3) {
            const more = document.createElement('button');
            more.textContent = 'Ещё · ' + (notes.length - 3);
            more.onclick = () => jump(dialog, '[data-effects]', 'summary');
            note.append(' ', more);
          }
          if (hero(a)) continue;
          if (i === frame.turn && a.action) {
            const m = window.CharmState.mods(inventory, a.id);
            const info = find('.combat-action span');
            if (info)
              info.textContent =
                a.action +
                [
                  m.hit ? 'Атака ' + window.SpellRules.signed(m.hit) : '',
                  m.damage ? 'Урон +' + m.damage : '',
                ]
                  .filter(Boolean)
                  .map((t) => ' · Эффект · ' + t)
                  .join('');
          }
          row.querySelector('[data-hero-ac]').textContent =
            a.ac + window.CharmState.mods(inventory, a.id).ac;
          const hp = health.value(id, a);
          const info = find(`[data-npc="${a.id}"]`);
          const edit = row.querySelector('[data-vitals]');
          edit.textContent = hp + ' / ' + a.hp;
          edit.setAttribute('aria-label', `Урон и лечение · ${a.name} · ${edit.textContent}`);
          edit.title = 'Урон и лечение';
          edit.disabled = info.querySelector('[data-change-health]').disabled;
          row.classList.toggle('empty', hp === 0);
          const undo = info.querySelector('[data-undo-health]');
          const quick = row.querySelector('[data-revert-hp]');
          quick.hidden = undo.hidden;
          quick.textContent = undo.textContent;
          quick.setAttribute('aria-label', undo.getAttribute('aria-label') ?? '');
        }
        window.MoveBook.refresh();
        window.ActionBook.render();
      };
    }
    return { show, refresh: () => refresh?.() };
  }
  function weapon(actor, prepared) {
    window.TableRolls.composer({
      actor,
      publish: window.TableProjector.publish,
      render: el('panel').open ? dicePanel : undefined,
      ...prepared,
    });
  }
  window.CombatDesk = { connect, restart, weapon };
})();
