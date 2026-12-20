(() => {
  const S = window.StrikeRules,
    V = window.StrikeView;
  const current = () => document.querySelector('[data-open-quests]')?.dataset.openQuests;
  const arms = (id) => V.weapons(window.GrowthStats.current(id));
  let owner,
    packet,
    online = false,
    screen;
  const mine = () => (owner && current() === owner ? packet : null);
  function label(r) {
    if (r.status === 'cancel') return 'Урон отменён';
    if (r.status === 'waiting') return V.verdict[r.outcome] + ' · Ждём мастера';
    return V.verdict[r.outcome] + (r.damage ? ' · Урон ' + r.damage : '');
  }
  function refresh() {
    const b = document.querySelector('[data-strike-seat]');
    if (!b) return;
    const data = mine(),
      r = data?.receipt;
    b.hidden = !data;
    b.textContent = !data
      ? ''
      : !online
        ? 'Атака · Нет связи'
        : data.offer
          ? data.offer.exit !== undefined
            ? 'Реакция · Провоцированная атака'
            : 'Ваш ход · Атаковать · Раунд ' + data.offer.round
          : (r.prepared
              ? 'Подготовленная атака №'
              : r.exit === undefined
                ? 'Атака №'
                : r.ownDefense
                  ? 'По вам · Атака №'
                  : 'Реакция · Атака №') +
            r.n +
            ' · ' +
            label(r);
    b.onclick = () => open(false);
    const feed = document.querySelector('[data-strike-feed]');
    if (feed) {
      feed.hidden = b.hidden;
      feed.textContent = b.textContent;
      feed.onclick = b.onclick;
    }
    document.querySelector('[data-strike-local]').onclick = () => open(!mine()?.offer);
    screen?.update();
  }
  function sync(id, data) {
    const invited = data?.offer && packet?.offer?.token !== data.offer.token;
    const changed = owner !== id || !online || JSON.stringify(packet) !== JSON.stringify(data);
    online = true;
    owner = id;
    packet = data;
    if (changed) refresh();
    if (invited && id === current() && !document.querySelector('dialog[open]')) {
      const box = document.querySelector('[data-strike-seat]')?.getBoundingClientRect();
      if (box && (box.top < 0 || box.bottom > window.innerHeight - 65))
        window.AtTable.tell(
          data.offer.exit !== undefined
            ? 'Можно потратить реакцию. Откройте «Лист» и выберите атаку.'
            : 'Ваш ход · Откройте «Лист» и нажмите «Атаковать».',
        );
    }
  }
  function lost(final) {
    online = false;
    if (final) owner = packet = null;
    refresh();
  }
  function open(local) {
    if (document.querySelector('dialog.strike[open]')) return;
    const id = current();
    const { d, root, notice } = V.modal(
      'Атака · ' + window.LighthouseHeroes[id].name.split(' ')[0],
    );
    let busy = false,
      last,
      shown,
      review = false;
    const inv = window.SheetInventory;
    const state = () =>
      JSON.stringify([local ? null : mine(), arms(id), !local && !mine()?.offer && online]);
    function availability() {
      const roll = root.querySelector('[data-strike-roll]');
      if (local || !roll) return;
      const waiting = busy || !online || !inv.ready(id);
      const pass = root.querySelector('[data-reach-pass]');
      if (pass) pass.disabled = waiting;
      const grip = root.querySelector('[data-strike-grip]');
      if (grip) grip.disabled = waiting;
      roll.dataset.waiting = String(waiting);
      roll.disabled = waiting || roll.dataset.blocked === 'true';
      roll.textContent = !online ? 'Нет связи' : waiting ? 'Ждём книгу…' : 'Атаковать';
    }
    function draw() {
      notice('');
      d.scrollTop = 0;
      last = state();
      const { offer, receipt } = mine() ?? {},
        react = !local && offer?.exit !== undefined,
        weapons = react
          ? window.ReachRules.weapons(
              arms(id),
              window.SightRules.distance(offer.targets[0].ray.a, offer.targets[0].ray.b),
            )
          : arms(id);
      // Keep the last displayed invitation even across a withdrawal. A new
      // one may reuse the same figure numbers for entirely different actors.
      if (!local && offer) {
        if (shown && shown !== offer.token) review = true;
        shown = offer.token;
        if (review) {
          root.innerHTML = `<p>Мастер прислал новое приглашение. Сверьте цель и оружие для этой атаки.</p>
            <button class="rd-main" data-strike-review>Выбрать цель заново</button>`;
          root.querySelector('[data-strike-review]').onclick = () => {
            review = false;
            draw();
          };
          return;
        }
      }
      const practice = window.TableLAN
        ? 'Личный расчёт. Для боя за столом мастер приглашает вас с поля боя.'
        : 'Личный расчёт. Укажите защиту, которую назвал мастер.';
      if (!local && !offer) {
        root.innerHTML = receipt
          ? V.receipt(receipt)
          : '<p>Приглашение больше не действует. Дождитесь нового хода мастера.</p>';
        if (!online) notice('Нет связи. Последний результат может измениться.');
        return;
      }
      if (!weapons.length) {
        root.innerHTML =
          '<p>Нет доступного оружия. Откройте снаряжение и проверьте износ и предметы в руках.</p>';
        return;
      }
      const prompt = react
        ? `<div data-reach-ask>Провоцированная атака · ${window.SightView.cell(offer.targets[0].ray.b)} → ${window.SightView.cell(offer.exit)}
      <small>Бросок тратит реакцию. Урон подтвердит мастер.</small></div>`
        : '';
      root.innerHTML = `${prompt}<p ${react ? 'hidden' : ''}>${local ? practice : 'Раунд ' + offer.round + ' · Выберите цель. Урон подтвердит мастер.'}</p>
       <form>${V.form(weapons, local ? null : offer.targets, local ? null : offer)}
       ${react ? '<div class="reach-choices">' : ''}<button class="rd-main" data-strike-roll>${local ? 'Рассчитать атаку' : 'Атаковать'}</button>${react ? '<button type="button" data-reach-pass>Пропустить</button></div>' : ''}</form>
       ${local ? '<small>Здоровье в партии не меняется.</small>' : receipt ? '<details><summary>Предыдущая атака</summary>' + V.receipt(receipt) + '</details>' : ''}`;
      availability();
      const f = root.querySelector('form');
      const values = V.setup(f, weapons, local ? null : offer.targets, local ? null : offer);
      if (!local && !react && window.ActionSheet.personal(id)) {
        window.GripView.shortcut(d, f, offer.targets, window.ActionSheet.open);
        availability();
      }
      const pass = root.querySelector('[data-reach-pass]');
      if (pass)
        pass.onclick = async () => {
          if (busy || !online || last !== state() || id !== current()) return;
          busy = true;
          availability();
          const error = await inv.send(id, { type: 'strike', token: offer.token, pass: true });
          busy = false;
          if (!d.open || id !== current()) return;
          if (!error) return d.close();
          draw();
          notice(window.TradeRules.errors[error] ?? 'Проверьте ответ мастера.');
        };
      const number = (k) => Number(f.elements.namedItem(k).value);
      f.onsubmit = async (e) => {
        e.preventDefault();
        if (busy) return;
        if (last !== state() || id !== current()) {
          draw();
          return notice('Данные изменились. Проверьте цель и оружие.');
        }
        const { target, weapon, extra, plan, manual } = values();
        if (plan.blocked) return notice(S.errors.strikeBlocked);
        if (local) {
          const profile = weapons.find((w) => w.id === weapon).profile;
          const roll = S.roll(
            profile,
            number('ac') + plan.bonus,
            extra,
            plan.adv,
            V.random,
            manual,
          );
          const hp = f.elements.namedItem('hp').value ? number('hp') : null;
          root.innerHTML =
            V.details(roll, hp, number('temp')) +
            '<small>Личный расчёт · Здоровье в партии не меняется.</small><button data-strike-again>Ещё атака</button>';
          root.querySelector('button').onclick = draw;
          d.scrollTop = 0;
          return;
        }
        busy = true;
        availability();
        notice('Книга проверяет атаку…');
        const err = await inv.send(id, { type: 'strike', token: offer.token, target, weapon });
        busy = false;
        if (!d.open || id !== current()) return;
        if (state() === last) availability();
        else draw();
        if (err) notice(window.TradeRules.errors[err] ?? 'Проверьте результат у мастера.');
      };
    }
    screen = {
      update() {
        if (id !== current() || (!local && owner !== id)) return d.close();
        if (!d.open || busy) return;
        // A transport change alone never replaces live select controls.
        if (state() === last) availability();
        else draw();
      },
    };
    d.onclose = () => {
      screen = null;
    };
    draw();
    d.showModal();
  }
  window.addEventListener('inventory-change', () => screen?.update());
  function prepared() {
    const info = mine();
    if (online && info?.receipt?.prepared && !info.offer) open(false);
  }
  window.StrikeSheet = { sync, lost, refresh, prepared };
})();
