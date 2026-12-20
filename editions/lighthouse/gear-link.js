(() => {
  const { esc } = window.AtTable,
    r = window.GearRules,
    v = window.GearView;
  class GearLink extends HTMLElement {
    connectedCallback() {
      this.innerHTML =
        '<button type="button" data-gear-open aria-live="polite" aria-haspopup="dialog"></button>';
      const button = this.firstChild;
      let choice;
      button.onclick = (e) => {
        e.stopPropagation();
        window.GearPanel.open({ by: choice });
      };
      this.refresh = () => {
        const io = window.GearConnection.connect(),
          id = io.id;
        const data = id && !io.linked ? io.read(id) : null;
        const team = io.book && !this.closest('.cargo') && data;
        choice = team
          ? (r.ids.find((k) => data.gear.people[k]?.pieces.some((p) => !p.hp)) ??
            r.ids.find((k) => data.gear.people[k]?.pieces.some((p) => p.hp < p.max)) ??
            r.ids.find((k) => data.gear.people[k]?.pieces.some((p) => p.on)))
          : undefined;
        const a = team
          ? { pieces: Object.values(data.gear.people).flatMap((a) => a.pieces) }
          : data
            ? r.row(data.gear, id)
            : null;
        const worn = a?.pieces.filter((p) => p.on) ?? [],
          broken = a?.pieces.filter((p) => !p.hp) ?? [];
        const damaged = a ? v.repairable(a) : [];
        const caption = io.linked
          ? 'Личные вещи доступны по коду игрока'
          : !a
            ? 'Ждём данные'
            : !io.ready()
              ? 'Нет связи с книгой'
              : team
                ? 'В группе надето · ' +
                  worn.length +
                  (damaged.length ? ' · Нужен ремонт · ' + damaged.length : ' · Выбрать героя')
                : broken.length
                  ? 'Сломано · ' +
                    broken[0].name +
                    (broken.length > 1 ? ' и ещё ' + (broken.length - 1) : '')
                  : 'Надето · ' +
                    worn.length +
                    ' из 4' +
                    (damaged.length
                      ? ' · Нужен ремонт · ' + damaged.length
                      : worn.length
                        ? ' · Всё исправно'
                        : ' · Выбрать вещи');
        if (this.getAttribute('mode') === 'weapons') {
          for (const hint of this.closest('details').querySelectorAll('[data-condition]')) {
            const p = a?.pieces.find(
              (it) => (it.base || 'item-' + it.id) === hint.dataset.condition,
            );
            hint.textContent =
              p && data.gear.people[id]
                ? (p.on
                    ? 'В руке'
                    : !p.hp
                      ? 'Сломано'
                      : p.effect || worn.some((it) => it.base || it.effect?.weapon)
                        ? 'Наденьте из запаса'
                        : 'В запасе · Без свойств оружия') +
                  ' · ' +
                  p.hp +
                  '/' +
                  p.max
                : '';
          }
        }
        button.disabled = !a;
        button.dataset.active = !!damaged.length;
        const quick = this.closest('.satchel')
          ?.closest('dialog')
          ?.querySelector('[data-gear-quick]');
        if (quick) {
          quick.disabled = button.disabled;
          quick.dataset.active = button.dataset.active;
          quick.setAttribute('aria-label', 'Снаряжение · ' + caption);
        }
        if (caption === button.dataset.caption) return;
        button.dataset.caption = caption;
        button.innerHTML =
          v.icon('hand') +
          '<span><strong>Снаряжение</strong><small>' +
          esc(caption) +
          '</small></span><b aria-hidden="true">›</b>';
      };
      this.refresh();
      window.addEventListener('inventory-change', this.refresh);
    }
    disconnectedCallback() {
      window.removeEventListener('inventory-change', this.refresh);
    }
  }
  customElements.define('gear-link', GearLink);
})();
