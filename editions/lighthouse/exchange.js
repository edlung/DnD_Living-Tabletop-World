// Transfers are one transaction across the two saved satchels in this profile.
(() => {
  const { read, write, exclusive, esc, tell } = window.AtTable;
  const { entry, fields, apply } = window.TableBackup;
  const heroes = window.LighthouseHeroes;
  const blank = () => ({ coins: 0, log: [] });
  const valid = (p) =>
    fields(p, ['coins', 'log']) &&
    Number.isInteger(p.coins) &&
    p.coins >= 0 &&
    p.coins <= 999999 &&
    Array.isArray(p.log) &&
    p.log.length <= 30 &&
    p.log.every(
      (e) =>
        fields(e, ['by', 'delta', 'why']) &&
        typeof e.by === 'string' &&
        Object.hasOwn(heroes, e.by) &&
        Number.isInteger(e.delta) &&
        e.delta !== 0 &&
        Math.abs(e.delta) <= 999999 &&
        typeof e.why === 'string' &&
        e.why.length <= 80,
    );
  const extension = {
    key: 'purse',
    version: 4,
    valid,
    entry: (d) => entry('purse', d),
    snapshot: () => read('purse'),
    describe: (d) => 'Казна · ' + d.coins,
  };
  function mount(host, id, get, update) {
    const { initial, valid: kitValid } = window.Satchel;
    host.innerHTML = `<summary>Передать вещь · Казна команды</summary>
     <p>Передача между тремя листами этой партии на данном устройстве. На других устройствах внесите изменения вручную.</p>
     <form data-give><label>Предмет<select name="stock"></select></label>
      <label>Кому<select name="target">${Object.entries(heroes)
        .filter(([k]) => k !== id)
        .map(([k, h]) => `<option value="${k}">${esc(h.name)}</option>`)
        .join('')}</select></label>
      <label>Количество<input name="amount" type="number" required min="1" value="1"></label>
      <button class="subtle">Передать</button></form>
     <h4 data-balance></h4>
     <form data-purse>
       <label>Операция<select name="direction"><option value="1">Пополнить</option><option value="-1">Потратить</option></select></label>
       <label>Монеты<input name="coins" required type="number" min="1" max="999999"></label>
       <label>За что<input name="why" maxlength="80"></label>
       <button class="subtle">Записать</button>
     </form><div data-entry-log></div>`;
    const give = host.querySelector('[data-give]');
    const { stock: item, target, amount } = give.elements;
    const purse = host.querySelector('[data-purse]');
    function render() {
      item.innerHTML = get()
        .items.map((v, i) =>
          v.kind === 'ability' || !v.count
            ? ''
            : `<option value="${i}">${esc(v.name)} × ${v.count}</option>`,
        )
        .join('');
      const empty = !item.options.length;
      if (empty) item.innerHTML = '<option value="">Нет вещей для передачи</option>';
      item.disabled =
        amount.disabled =
        target.disabled =
        give.querySelector('button').disabled =
          empty;
      item.onchange = () => {
        amount.max = String(get().items[Number(item.value)]?.count ?? 0);
        amount.value = '1';
      };
      item.onchange();
    }
    function showMoney() {
      const d = read('purse') ?? blank();
      if (!valid(d)) {
        purse.hidden = true;
        return tell('Не удалось прочитать казну.');
      }
      host.querySelector('[data-balance]').textContent = 'Казна · ' + d.coins;
      host.querySelector('[data-entry-log]').innerHTML = d.log
        .map(
          (e) =>
            `<p>${esc(heroes[e.by].name)} · ${e.delta > 0 ? '+' : ''}${e.delta} ${esc(e.why)}</p>`,
        )
        .join('');
    }
    give.onsubmit = (e) => {
      e.preventDefault();
      const from = get();
      const k = Number(item.value),
        to = target.value,
        count = amount.valueAsNumber;
      void exclusive(() => {
        const source = read('kit-' + id) ?? initial(id);
        if (
          !Object.hasOwn(heroes, to) ||
          id === to ||
          !kitValid(source) ||
          JSON.stringify(source.items) !== JSON.stringify(from.items)
        )
          return tell('Рюкзак изменился. Перечитайте его перед передачей.');
        const received = read('kit-' + to) ?? initial(to);
        const part = source.items[k];
        if (
          !kitValid(received) ||
          !part ||
          part.kind === 'ability' ||
          count < 1 ||
          count > part.count ||
          !Number.isInteger(count)
        )
          return tell('Проверьте количество и получателя.');
        const same = received.items.find((v) => v.name === part.name && v.kind === part.kind);
        if (same) same.count += count;
        else received.items.push({ ...part, count });
        part.count -= count;
        if (!part.count) source.items.splice(k, 1);
        if (!kitValid(received))
          return tell('У получателя нет места. Ограничение — 48 позиций и до 999 единиц каждой.');
        const finish = window.TableVault.before('Передача · ' + part.name);
        try {
          apply([entry('kit-' + id, source), entry('kit-' + to, received)]);
        } catch (error) {
          return tell(
            error.message === 'rollback'
              ? 'Сбой возврата. Проверьте оба рюкзака.'
              : 'Передача отменена. Прежние количества сохранены.',
          );
        }
        finish?.();
        update(source);
        tell('Передано · ' + heroes[to].name + ' · ' + part.name + ' × ' + count);
      });
    };
    purse.onsubmit = (e) => {
      e.preventDefault();
      const { coins, why, direction } = purse.elements;
      const delta = coins.valueAsNumber * Number(direction.value);
      const row = { by: id, delta, why: why.value.trim() };
      void exclusive(() => {
        const d = read('purse') ?? blank();
        if (!valid(d)) return;
        d.coins += delta;
        d.log = [row, ...d.log].slice(0, 30);
        if (!valid(d)) return tell(d.coins < 0 ? 'Не хватает монет.' : 'Максимум 999 999 монет.');
        if (!write('purse', d)) return;
        coins.value = why.value = '';
        showMoney();
        tell('Казна · ' + d.coins);
      });
    };
    host.ontoggle = showMoney;
    showMoney();
    return render;
  }
  window.TableExchange = { mount, extension };
})();
