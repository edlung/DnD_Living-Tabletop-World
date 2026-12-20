(() => {
  const B = window.StrikeBook,
    J = window.StrikeJournal,
    V = window.StrikeView,
    S = window.StrikeRules;
  const { esc } = window.AtTable;
  let button, refresh, unseen;
  function latest() {
    const row = J.read()?.[0];
    return (row?.player || row?.prepared) && row.status === 'done' && !S.result(row.roll).damage
      ? row
      : null;
  }
  function update() {
    if (!button?.isConnected) return;
    const waiting = B.pending();
    button.textContent = waiting
      ? 'Урон · ' + S.result(waiting.roll).damage
      : unseen
        ? V.verdict[S.result(unseen.roll).outcome]
        : 'Атака';
    button.dataset.pending = String(!!waiting);
    refresh?.();
  }
  function bind(node) {
    button = node;
    unseen = null;
    node.onclick = open;
    update();
  }
  function history(log) {
    if (!log.length) return '';
    return `<details data-strike-history><summary>Журнал атак · ${log.length}</summary>
      ${log.map((row) => `<div class="strike-log"><b>№${row.n} · ${esc(J.line(row))}</b><small>d20 · ${row.roll.dice.join(' и ')}${row.roll.hits.length ? ' · Кубики урона · ' + row.roll.hits.join(' + ') : ''}</small></div>`).join('')}</details>`;
  }
  function open() {
    if (document.querySelector('dialog.strike[open]')) return;
    const H = window.ReachBook;
    let gate = H.current();
    const { d, root, notice } = V.modal(
      gate || B.pending()?.exit
        ? 'Провоцированная атака'
        : (B.pending() ?? unseen)?.prepared
          ? 'Подготовленная атака'
          : 'Атака',
    );
    let busy = false,
      showResult = !gate && !!unseen,
      seen,
      stamp;
    unseen = null;
    update();
    const find = (k) => root.querySelector('[data-strike-' + k + ']');
    const issue = (e) => window.TradeRules.errors[e] ?? S.errors.strikeSave;
    async function run(action) {
      if (busy) return;
      busy = true;
      root.inert = true;
      let err;
      try {
        err = await action();
      } finally {
        busy = false;
        root.inert = false;
      }
      if (!d.open) return;
      if (err) {
        if (err === 'strikeExpired' || err === 'strikePending') draw();
        notice(issue(err));
      } else {
        showResult = true;
        draw();
      }
    }
    function controls(used = false) {
      if (!gate) return;
      if (gate !== H.current()) {
        root.innerHTML = '<p>Поле изменилось. Закройте окно и сверьте движение.</p>';
        return;
      }
      const stop = H.status(gate);
      const next = used || gate.declined ? 'Продолжить путь' : 'Пропустить удар';
      const current = window.SightView.cell(window.SightRules.index(gate.f.pieces[gate.f.turn]));
      const message = gate.declined
        ? 'Игрок отказался от удара. Реакция сохранена.'
        : used
          ? 'Реакция потрачена.'
          : 'Досягаемость ' + gate.event.ft + ' фт · Удар до выхода. Можно сохранить реакцию.';
      root.insertAdjacentHTML(
        'afterbegin',
        `<div class="reach-note" data-reach-info>
        <strong>${esc(H.label(gate))}</strong><small>${esc(stop || message)}</small></div>`,
      );
      const buttons = `<div class="reach-controls">
        ${stop ? '' : `<button data-reach-resume>${next}</button>`}
        <button data-reach-stop>Остановиться · ${current}</button></div>`;
      const ref = root.querySelector(
        used ? '[data-strike-history]' : 'form, [data-strike-history]',
      );
      if (ref) ref.insertAdjacentHTML('beforebegin', buttons);
      else root.insertAdjacentHTML('beforeend', buttons);
      root.querySelector('[data-reach-stop]').onclick = () => d.close();
      const resume = root.querySelector('[data-reach-resume]');
      if (resume)
        resume.onclick = () => {
          if (busy) return;
          busy = true;
          const err = H.resume(gate);
          busy = false;
          if (err) return notice(err);
          gate = H.current();
          if (!gate) return d.close();
          showResult = false;
          draw();
        };
    }
    function result(row, c, log) {
      const { source, target } = J.names(row);
      const { damage } = S.result(row.roll);
      const waiting = row.status === 'waiting',
        cancel = row.status === 'cancel';
      const ok = waiting && B.matches(row, c);
      const stopped = !gate && row.exit;
      const magic = target.id === 'asya' ? window.BookInventory.state()?.powers?.asya?.magic : null;
      const concentration =
        magic?.rewind?.version === row.version + 1 && row.status === 'done' && damage
          ? magic.note
          : '';
      const state = cancel ? 'Урон отменён. Здоровье не менялось.' : damage ? 'Урон применён.' : '';
      root.innerHTML = `<h3>${esc(source.name)} → ${esc(V.targetName({ index: row.target, name: target.name }))}</h3>
       <small>${row.exit ? 'Провоцированная атака · ' : row.prepared ? 'Подготовленная атака · ' : ''}Атака №${row.n} · Раунд ${row.round} · ${esc(row.name)} · ${row.player ? 'Бросок игрока' : row.shared ? 'Результат для игрока' : 'За ширмой'}</small>
       ${row.path ? '<small>' + window.SightView.history(row.path) + '</small>' : ''}
       ${V.effects(row.path?.effects)}
       ${concentration ? '<p class="spell-feedback">' + esc(concentration) + '</p>' : ''}
       ${stopped ? '<small>Путь остановлен · ' + window.SightView.cell(row.exit.at) + '. Выберите оставшийся путь на поле.</small>' : ''}
       ${V.details(row.roll, cancel || (waiting && !ok) ? null : row.hp, row.temp)}
       ${
         waiting
           ? `${ok ? '<p>Здоровье изменится после подтверждения.</p>' : '<p class="strike-warn">Изменились ход или параметры участников. Вернитесь к исходному ходу или отмените урон и пересчитайте атаку.</p>'}
       <button class="rd-main" data-strike-apply ${ok ? '' : 'disabled'}>Применить урон · ${damage}</button>
       <button data-strike-cancel>Отменить урон</button>`
           : gate
             ? state
               ? '<p>' + state + '</p>'
               : ''
             : `${state ? '<p>' + state + '</p>' : ''}<button data-strike-again>${stopped || row.prepared ? 'Вернуться на поле' : c?.actions.canAttack ? 'Ещё атака' : 'Сверить действия и цель'}</button>`
       }
       ${history(log)}`;
      if (waiting) {
        find('apply').onclick = () => run(() => B.resolve(row.n, true));
        find('cancel').onclick = () => run(() => B.resolve(row.n, false));
      } else if (gate) controls(true);
      else
        find('again').onclick = () => {
          if (stopped || row.prepared) return d.close();
          showResult = false;
          draw();
          const f = root.querySelector('form');
          if (!f || c?.fight !== row.fight || c.turn !== row.turn) return;
          for (const key of ['target', 'weapon']) {
            const select = f.elements.namedItem(key);
            if ([...select.options].some((o) => o.value === String(row[key])))
              select.value = String(row[key]);
          }
          f.onchange();
        };
    }
    function draw() {
      const c = B.scene(),
        log = J.read();
      seen = log?.[0]?.n ?? 0;
      stamp = c?.stamp;
      notice('');
      d.scrollTop = 0;
      if (!log) return notice('Не удалось прочитать журнал атак. Проверьте копию книги.');
      if (B.pending(log) || (showResult && log.length)) return result(log[0], c, log);
      if (gate && (!B.possible(c) || !c.actions.canAttack || gate !== H.current())) {
        root.innerHTML = gate.declined
          ? ''
          : '<p>Удар недоступен. Изменились видимость, здоровье, оружие или реакция.</p>';
        return controls();
      }
      if (!B.possible(c)) {
        const hint = !c
          ? 'Сначала сохраните здоровье и проверьте записи боя.'
          : !c.from.hp
            ? 'У участника нет здоровья. Действия определяет мастер.'
            : !c.weapons.length
              ? 'Нет доступного оружия. Проверьте экипировку героя.'
              : 'Нет противников со здоровьем.';
        root.innerHTML = `<p>${hint}</p>${history(log)}`;
        return;
      }
      const { source, round, targets, weapons, live, actions } = c;
      const hintCost = gate
        ? 'При броске спишется реакция'
        : actions.canAttack
          ? actions.extra
            ? 'Дополнительная атака · Без нового действия'
            : 'При броске спишется действие'
          : actions.reason || 'Действие потрачено. Сверьте расход или передайте ход.';
      const connected = !!window.TableLAN?.active();
      const invite = connected && J.hero(source) && (!gate || live);
      const offer = B.offered(c, log);
      const last = window.ActionLedger.snapshot()?.[c.fight]?.contests?.[0];
      const detail =
        !gate && last?.who === c.turn && last?.round === round ? window.GripView.result(last) : '';
      const hint =
        (window.TableLAN?.hp(source.id) === null ? 'Телефон пока не подключён. ' : '') +
        'Игрок увидит имена целей, клетки и условия атаки. Здоровье и защита целей останутся у мастера.';
      root.innerHTML = `<h3>${esc(source.name)} · Раунд ${round}</h3>
       ${detail}<div data-strike-cost>${esc(hintCost)}${!actions.canAttack ? '<button data-strike-actions>Действия в бою</button>' : ''}</div>
       ${
         offer
           ? `<div class="rd-box"><strong>Ждём атаку с телефона</strong><p>${gate ? 'Игрок может атаковать или отказаться. Закрытие остановит путь.' : 'Приглашение действует, пока открыт этот ход. Можно закрыть окно атаки и оставить поле открытым.'}</p>
       <button data-strike-withdraw>Отозвать приглашение</button></div>`
           : `<form data-paid="${!actions.canAttack}">
       ${V.form(weapons, targets, null, !!gate)}
       ${connected && (!gate || live) ? `<label class="strike-check"><input type="checkbox" name="shared" ${live ? 'checked' : ''}>${J.hero(source) ? 'Показать итог владельцу героя' : 'Показать итог игроку, которого атакуют'}</label>` : ''}
       ${invite && gate ? '<div class="reach-choices">' : ''}
       <button class="rd-main" data-strike-roll>Бросить атаку</button>
       ${
         invite
           ? `<button type="button" data-strike-invite>Пригласить игрока${gate ? '' : ' · ' + esc(source.name.split(' ')[0])}</button>${gate ? '</div>' : ''}
       <small>${hint} На телефон передаются условия броска. Свои кубики вводит только мастер.</small>`
           : ''
       }
       </form>`
       }
       ${history(log)}`;
      if (gate) controls();
      if (find('actions')) find('actions').onclick = window.ActionBook.open;
      if (offer) {
        find('withdraw').onclick = B.withdraw;
        return;
      }
      const f = root.querySelector('form');
      const values = V.setup(f, weapons, targets);
      if (!gate && actions.canAttack)
        window.GripView.shortcut(d, f, targets, window.ActionBook.open);
      if (invite) find('invite').disabled = !actions.canAttack;
      const mark = stamp,
        n = seen;
      f.onsubmit = (e) => {
        e.preventDefault();
        const draft = {
          ...values(),
          stamp: mark,
          n,
          shared: f.elements.namedItem('shared')?.checked,
        };
        void run(() => B.attack(draft));
      };
      if (invite)
        find('invite').onclick = () => {
          if (!f.reportValidity()) return;
          const { adv, extra } = values();
          const err = B.invite(mark, n, adv, extra);
          if (err) notice(issue(err));
        };
    }
    refresh = () => {
      if (!d.open || busy) return;
      const c = B.scene(),
        log = J.read();
      if ((log?.[0]?.n ?? 0) !== seen || (B.pending(log) && !find('apply'))) {
        showResult = true;
        draw();
      } else if (c?.stamp !== stamp) {
        draw();
        if (!gate?.declined && !root.querySelector('[data-grip-result]'))
          notice('Параметры изменились. Проверьте цель и оружие.');
      } else if (!showResult && !B.pending(log) && !!B.offered(c, log) !== !!find('withdraw'))
        draw();
    };
    d.onclose = () => {
      refresh = null;
      if (gate && gate === H.current()) H.finish();
    };
    draw();
    d.showModal();
  }
  window.addEventListener('inventory-change', update);
  window.addEventListener('strike-change', () => {
    if (!refresh) unseen = latest();
    update();
  });
  window.StrikeDesk = { bind, open };
})();
