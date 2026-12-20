(() => {
  const { esc } = window.AtTable;
  const rules = window.TradeRules,
    heroes = window.LighthouseHeroes;
  const who = (k) => (k === 'dm' ? 'Мастер' : heroes[k].name);
  function mount(area, owner, current, send, options) {
    const find = (s) => area.querySelector(s);
    const host = find('[data-exchange]');
    host.innerHTML = `<summary>Передать вещь · Казна команды</summary>
      <div class="cargo-transfer">
      <h4>Передать вещь</h4>
      <form data-give>
      <label>Что передать<select name="stock" required></select></label>
      <label>Кому<select name="target" required></select></label>
      <label>Сколько<input name="amount" type="number" inputmode="numeric" required min="1" value="1"></label>
      <p class="cargo-preview" data-give-preview></p>
      <button class="solid">Передать</button></form>
      <div data-moves></div></div>
      <section class="cargo-money">
      <h4 data-balance tabindex="-1" aria-live="polite"></h4>
      <button class="paper-action" data-opening hidden></button>
      <form data-purse>
        <label>Операция<select name="direction"><option value="1">Пополнить</option><option value="-1">Потратить</option></select></label>
        <label>Монеты<input name="coins" required type="number" inputmode="numeric" min="1" max="999999"></label>
        <label>За что<input name="why" maxlength="80" placeholder="Например, ремонт корабля"></label>
        <p class="cargo-preview" data-money-preview></p>
        <button class="solid">Записать</button>
      </form>
      <h4>Последние операции</h4><div data-entry-log></div></section>`;
    const give = find('[data-give]'),
      purse = find('[data-purse]');
    const { stock, target, amount } = give.elements,
      { direction, coins, why } = purse.elements;
    let selected, lastOwner, history;
    const balance = find('[data-balance]'),
      link = find('[data-coins-link]');
    const key = (i) => JSON.stringify([i.kind, i.name]);
    function jump(node) {
      host.open = true;
      const tab = node.matches('.cargo-money') ? 'coins' : 'trade';
      area
        .closest('#panel')
        ?.querySelectorAll('.pocket-sections button')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.section === tab)));
      if (options.reveal) options.reveal(node);
      else node.scrollIntoView({ block: 'nearest' });
    }
    link.onclick = () => jump(find('.cargo-money'));
    function preview() {
      const item = current().items[Number(stock.value)];
      const n = amount.valueAsNumber;
      const text = find('[data-give-preview]');
      if (stock.value === '' || !item) {
        text.textContent = stock.disabled
          ? 'Передавать можно вещи и расходники с остатком больше нуля.'
          : 'Список изменился. Выберите вещь для передачи.';
        return;
      }
      amount.max = String(item.count);
      text.textContent =
        (target.value ? who(target.value) + ' · ' : '') +
        item.name +
        ' · ' +
        (Number.isInteger(n) && n > 0 && n <= item.count
          ? 'останется ' + (item.count - n) + ' из ' + item.count
          : 'проверьте количество');
    }
    function pick(i) {
      stock.value = String(i);
      stock.onchange();
      jump(find('.cargo-transfer'));
      target.focus({ preventScroll: true });
    }
    function items() {
      const d = current(),
        id = owner(),
        other = rules.seats.filter((k) => k !== id);
      const usable = d.items
        .map((v, i) => ({ ...v, i }))
        .filter((v) => v.kind !== 'ability' && v.count > 0);
      const keep = id === lastOwner && usable.find((v) => key(v) === selected);
      const removed = selected && id === lastOwner && !keep && usable.length;
      if (id !== lastOwner) {
        target.innerHTML =
          '<option value="">Выберите героя</option>' +
          other.map((k) => `<option value="${k}">${esc(who(k).split(' ')[0])}</option>`).join('');
        lastOwner = id;
      }
      stock.innerHTML =
        usable.map((v) => `<option value="${v.i}">${esc(v.name)} × ${v.count}</option>`).join('') ||
        '<option value="">Нет вещей для передачи</option>';
      for (const input of give.elements) input.disabled = !usable.length;
      if (removed) {
        stock.prepend(new Option('Выберите вещь', '', true, true));
        stock.value = '';
        preview();
      } else if (keep) {
        stock.value = String(keep.i);
        preview();
      } else stock.onchange();
    }
    stock.onchange = () => {
      const item = current().items[Number(stock.value)];
      selected = item ? key(item) : null;
      amount.value = '1';
      preview();
    };
    amount.oninput = target.onchange = preview;
    give.onsubmit = (e) => {
      e.preventDefault();
      const d = current(),
        index = Number(stock.value);
      const item = d.items[index],
        count = amount.valueAsNumber,
        to = target.value;
      if (stock.value === '' || !item || !target.value) return;
      const line = item.name + ' × ' + count + ' → ' + who(to);
      void send(
        { type: 'give', version: d.version, index, to, count },
        'Передано · ' + line,
        () => {
          amount.value = '1';
          preview();
        },
      );
    };
    function estimate() {
      const n = coins.valueAsNumber;
      const old = current().purse.coins;
      const next = old + n * Number(direction.value);
      const hint = find('[data-money-preview]');
      hint.textContent = !coins.value
        ? ''
        : !Number.isInteger(n) || n < 1
          ? 'Введите целое число монет.'
          : next < 0
            ? 'Не хватает монет · доступно ' + old
            : next > 999999
              ? 'Максимум 999 999 монет.'
              : 'После операции · ' + next;
      hint.classList.toggle('over', next < 0 || next > 999999);
    }
    coins.oninput = direction.onchange = estimate;
    purse.onsubmit = (e) => {
      e.preventDefault();
      const delta = coins.valueAsNumber * Number(direction.value);
      void send(
        { type: 'coins', delta, why: why.value.trim() },
        (delta > 0 ? 'Внесено монет · ' : 'Списано монет · ') + Math.abs(delta),
        () => {
          coins.value = why.value = '';
          estimate();
        },
      );
    };
    function money() {
      const d = current(),
        p = d.purse;
      const signature = JSON.stringify([p, d.moves, d.unavailable, options.opening?.()]);
      if (signature === history) return;
      history = signature;
      const bring = find('[data-opening]');
      const old = options.opening?.();
      bring.hidden = !(old > 0 && !p.coins && !p.log.length);
      if (!bring.hidden) {
        bring.textContent = 'Перенести остаток с листа · ' + old;
        bring.onclick = () => {
          if (
            window.confirm(
              'Записать в общую казну ' +
                old +
                ' монет с этого листа? Для команды это делается один раз. Старый журнал останется у вас.',
            )
          )
            void send({ type: 'opening', delta: old }, 'Остаток перенесён · ' + old);
        };
      }
      balance.textContent = link.textContent = 'Казна · ' + (d.unavailable ? '—' : p.coins);
      estimate();
      find('[data-entry-log]').innerHTML =
        p.log
          .map(
            (row) =>
              `<div class="coin-row"><span>${esc(who(row.by))}${row.why ? `<small>${esc(row.why)}</small>` : ''}</span><b class="${row.delta < 0 ? 'over' : ''}">${row.delta > 0 ? '+' : ''}${row.delta}</b></div>`,
          )
          .join('') || '<p>Операций пока нет.</p>';
      find('[data-moves]').innerHTML = (d.moves ?? [])
        .slice(0, 5)
        .map(
          (m) =>
            `<p>${esc(who(m.from).split(' ')[0])} → ${esc(who(m.to).split(' ')[0])} · ${esc(m.name)} × ${m.count}</p>`,
        )
        .join('');
    }
    return { items, pick, money };
  }
  window.CargoExchange = { mount };
})();
