// A standalone sheet saves progression, HP and resources together. Joining a
// table never sends local XP or offers a player a way to award their own XP.
(() => {
  const { storageKey, exclusive, panel } = window.AtTable;
  const key = 'sheetGrowth',
    r = window.GrowthRules,
    seat = window.SheetInventory;
  const shared = !!window.TableLAN;
  function snapshot() {
    const raw = localStorage.getItem(storageKey(key));
    if (raw === null) return null;
    const data = JSON.parse(raw);
    if (!r.valid(data)) throw new Error(key);
    return data;
  }
  const extension = {
    key,
    version: 10,
    snapshot,
    valid: r.valid,
    entry: (v) => window.TableBackup.entry(key, v),
    describe: window.GrowthStats.describe,
  };
  function local(id) {
    const growth = snapshot() ?? undefined;
    const life = window.LifeSheet.extension.snapshot() ?? {};
    const powers = window.SheetPowers.extension.snapshot() ?? undefined;
    const selected = window.LifeSheet.local(id);
    if (!selected || !r.linked(growth, life, powers)) throw new Error(key);
    return { growth, life: { ...life, [id]: selected }, powers };
  }
  function state(id) {
    if (shared) {
      const stock = seat.current(id);
      return (
        stock && {
          growth: { [id]: stock.growth },
          life: { [id]: stock.life },
          powers: { [id]: stock.powers },
        }
      );
    }
    try {
      return local(id);
    } catch {
      return null;
    }
  }
  const current = (id) => {
    const data = state(id);
    return data ? r.row(data.growth, id) : null;
  };
  async function save(id, c) {
    let error = 'localSave';
    await exclusive(() => {
      if (window.SheetHealth.dirty()) {
        error = 'pendingHealth';
        return;
      }
      try {
        const result = r.change(local(id), id, c, true);
        if (result.error) {
          error = result.error;
          return;
        }
        const { growth, life, powers } = result.next;
        const plan = [extension.entry(growth)];
        if (life)
          plan.push(
            window.TableBackup.entry('hp-' + id, life[id].hp),
            window.LifeSheet.extension.entry(life),
            window.SheetPowers.extension.entry(powers),
          );
        const point = window.TableVault.before('Опыт и уровень');
        window.TableBackup.apply(plan);
        point?.();
        error = null;
      } catch {
        return;
      }
    });
    if (!error) window.dispatchEvent(new Event('inventory-change'));
    return error;
  }
  function open(id) {
    const dialog = panel('Опыт и уровень', '<div data-growth-sheet></div>');
    dialog.scrollTop = 0;
    window.GrowthView.mount(dialog.querySelector('[data-growth-sheet]'), id, {
      shared,
      read: () => state(id),
      send: shared ? seat.send : save,
      visit: (target, who) =>
        target === 'powers' ? window.SheetPowers.open(who) : window.PathView.open(who),
      ready: () => !shared || seat.ready(id),
    });
  }
  function button(b, id) {
    const d = current(id);
    b.disabled = !d;
    b.classList.toggle('growth-ready', !!d && r.ready(d));
    b.querySelector('strong').textContent = d ? 'Уровень ' + d.level : 'Уровень';
    b.querySelector('span').textContent = d
      ? r.ready(d)
        ? d.xp + ' · Повысить до ' + (d.level + 1)
        : 'Опыт ' + d.xp + (d.level < 5 ? ' / ' + r.floors[d.level + 1] : '')
      : shared
        ? 'Нет данных книги'
        : 'Проверьте копию';
    const meter = b.querySelector('progress');
    meter.hidden = !d;
    if (d) {
      meter.max = r.floors[d.level + 1] ?? d.xp;
      meter.value = Math.min(meter.max, d.xp);
    }
    b.onclick = () => open(id);
  }
  window.addEventListener('storage', (e) => {
    if (!shared && e.key === storageKey(key)) window.dispatchEvent(new Event('inventory-change'));
  });
  window.SheetGrowth = { local, extension, button, current, open };
})();
