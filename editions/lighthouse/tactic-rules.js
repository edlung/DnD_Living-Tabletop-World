// Shared grammar. The book supplies positions, costs, effects and results.
(() => {
  const choices = ['dash', 'disengage', 'dodge', 'help', 'ready'];
  const direct = [...choices, 'slip', 'cunningDash'];
  const form = (v, ...fields) => globalThis.StrikeRules.shape(v, ...fields);
  const num = (n, max, min = 0) => globalThis.StrikeRules.num(n, max, min);
  const text = (s) =>
    typeof s === 'string' && s.length <= 100 && !!s && s === s.trim() && !/[\p{Cc}\p{Cf}]/u.test(s);
  function command(c) {
    if (!c) return false;
    if (globalThis.CharmRules.command(c) || globalThis.AreaRules.command(c)) return true;
    if (globalThis.SpellRules.command(c) || globalThis.GripRules.command(c)) return true;
    if (c.key === 'undo') return form(c, 'key', 'item') && direct.includes(c.item);
    if (c.key === 'help') return form(c, 'key', 'target') && num(c.target, 4);
    if (c.key === 'ready')
      return (
        text(c.trigger) &&
        (form(c, 'key', 'task', 'trigger')
          ? text(c.task)
          : form(c, 'key', 'target', 'weapon', 'trigger') &&
            num(c.target, 4) &&
            num(c.weapon, Number.MAX_SAFE_INTEGER))
      );
    return form(c, 'key') && ['dash', 'disengage', 'dodge', 'fire', 'drop', 'dex'].includes(c.key);
  }
  const feet = (x, min = 0) => num(x, 60, min) && x % 5 === 0;
  const enemy = (who, target) => num(target, 4) && who < 3 !== target < 3;
  function valid(key, d, who) {
    if (d === undefined) return !['help', 'ready', 'dodge'].includes(key);
    if (!d || !direct.includes(key)) return false;
    if (key === 'dash' || key === 'cunningDash')
      return form(d, 'at', 'ft') && feet(d.at) && feet(d.ft, 5) && d.ft <= (who < 3 ? 30 : 20);
    if (key === 'slip' || key === 'disengage') return form(d, 'at') && feet(d.at);
    if (key === 'dodge') {
      const r = d.save;
      return (
        typeof d.used === 'boolean' &&
        (form(d, 'used') ||
          (form(d, 'used', 'save') &&
            form(r, 'first', 'second', 'bonus') &&
            num(r.first, 20, 1) &&
            num(r.second, 20, 1) &&
            (who < 3 ? num(r.bonus, 20, -10) : r.bonus === null)))
      );
    }
    if (key === 'help')
      return form(d, 'target', 'used') && enemy(who, d.target) && typeof d.used === 'boolean';
    const { status, ...task } = d;
    return (
      ['held', 'done', 'dropped'].includes(status) &&
      !Object.hasOwn(task, 'key') &&
      command({ key, ...task }) &&
      (task.task !== undefined || (enemy(who, task.target) && task.weapon > 0 === who < 3))
    );
  }
  const get = (b, key) => b.plans.find((p) => p.key === key);
  const held = (b) => (get(b, 'ready')?.status === 'held' ? get(b, 'ready') : null);
  const dash = (b) => b.plans.find((p) => p.ft);
  function summary(b) {
    const tags = [];
    if (b.active && b.spent.some((k) => ['dash', 'cunningDash'].includes(k))) tags.push('Рывок');
    if (b.active && b.safe) tags.push('Отход');
    if (get(b, 'dodge')) tags.push(b.dodging ? 'Уклонение' : 'Уклонение не действует');
    const help = get(b, 'help');
    if (help && !help.used) tags.push('Помощь против №' + (help.target + 1));
    if (held(b))
      tags.push(!b.active && b.reaction ? 'Подготовлено · Проверить условие' : 'Подготовлено');
    return tags.join(' · ');
  }
  globalThis.TacticRules = { choices, direct, command, valid, get, held, dash, summary };
})();
