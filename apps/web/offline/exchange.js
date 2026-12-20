// Transfers are one transaction across the two saved satchels in this profile.
(() => {
  const { read, write, exclusive } = window.AtTable;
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
  function money() {
    const d = read('purse') ?? blank();
    return valid(d) ? d : null;
  }
  function transact(id, previous, action, update) {
    const { initial, valid: kitValid } = window.Satchel;
    const { type, index, count, item, to } = action;
    let error = 'save';
    function change() {
      if (type === 'coins') {
        const d = money();
        if (!d) return 'Не удалось прочитать казну.';
        d.coins += action.delta;
        d.log = [{ by: id, delta: action.delta, why: action.why }, ...d.log].slice(0, 30);
        if (!valid(d)) return d.coins < 0 ? 'poor' : 'rich';
        return write('purse', d) ? null : 'Не удалось сохранить казну.';
      }
      const source = read('kit-' + id) ?? initial(id);
      if (!kitValid(source) || JSON.stringify(source.items) !== JSON.stringify(previous.items))
        return 'conflict';
      const part = source.items[index];
      if (type === 'give') {
        if (
          !part ||
          part.kind === 'ability' ||
          !Object.hasOwn(heroes, to) ||
          to === id ||
          !Number.isInteger(count) ||
          count < 1 ||
          count > part.count
        )
          return 'short';
        const received = read('kit-' + to) ?? initial(to);
        if (!kitValid(received)) return 'recipient';
        const same = received.items.find((x) => x.name === part.name && x.kind === part.kind);
        if (same) same.count += count;
        else received.items.push({ ...part, count });
        part.count -= count;
        if (!part.count) source.items.splice(index, 1);
        if (!kitValid(received)) return 'recipient';
        const finish = window.TableVault.before('Передача · ' + part.name);
        try {
          apply([entry('kit-' + id, source), entry('kit-' + to, received)]);
        } catch (e) {
          return e.message === 'rollback'
            ? 'Сбой возврата. Проверьте оба рюкзака.'
            : 'Передача отменена. Прежние количества сохранены.';
        }
        finish?.();
      } else {
        if (type === 'add') {
          const same = source.items.find((v) => v.kind === item.kind && v.name === item.name);
          if (same) same.count += item.count;
          else source.items.push(item);
        } else if (!part) return 'conflict';
        else if (type === 'drop') source.items.splice(index, 1);
        else if (type === 'set') part.count = count;
        else return 'invalid';
        if (!kitValid(source)) return 'full';
        if (!write('kit-' + id, source)) return 'Не удалось сохранить рюкзак.';
      }
      update(source);
      return null;
    }
    return Promise.resolve(
      exclusive(() => {
        error = change();
      }),
    ).then(() => error);
  }
  window.TableExchange = { extension, transact, money, blank };
})();
