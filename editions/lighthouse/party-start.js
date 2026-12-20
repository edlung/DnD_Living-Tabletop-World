// A slot is local to one role. Only its number travels with an invitation.
(() => {
  const { esc, panel, icon } = window.AtTable;
  const slots = window.TableSlots;
  // Use only the existence of this role's records. A saved point alone
  // protects a number even after ordinary local storage has been cleared.
  function used(spec, i, saved) {
    return (
      saved.includes(i) ||
      slots.named(i) ||
      history.state?.[slots.scope('ltw:offline:points:' + spec.role, i)]?.length ||
      spec.occupied(i)
    );
  }
  function open(spec) {
    const player = spec.role === 'player';
    const d = panel(
      player ? 'Выберите партию' : 'Новая партия',
      `<section class="party-start" data-parties>
      <p class="party-current">Сейчас · ${esc(slots.label())}</p>
      <p class="party-warning" role="status" data-limit></p>
      <p data-problem role="alert"></p>
      ${
        player
          ? '<p>Выберите номер, который назвал мастер.</p>'
          : `<form data-new-party hidden><label>Название для мастера <small>· по желанию</small>
         <input name="title" maxlength="40" autocomplete="off"></label>
         <button class="solid" type="submit"></button>
       </form><p data-new-hint></p>`
      }
      <div class="party-list" data-numbers>Проверяем записи…</div>
      <p class="party-note">${player ? 'Герои и записи каждой партии хранятся отдельно.' : 'При смене номера книга откроется заново. Названия видны только мастеру.'}</p>
      <div class="party-actions">
        <button class="subtle" data-return>${player ? 'К героям' : 'Назад'}</button>
        <button class="subtle" data-manage>${icon('shelf')} Сохранения</button>
      </div>
    </section>`,
    );
    d.scrollTop = 0;
    const area = d.querySelector('[data-parties]');
    const find = (s) => area.querySelector(s);
    const list = find('[data-numbers]');
    const form = find('form');
    const submit = find('form button');
    const message = find('[data-problem]');
    const hint = find('[data-new-hint]');
    const busy = () =>
      spec.blocked(false) ||
      (!player && window.TableLAN?.active()
        ? 'Сначала закройте доступ в разделе «Устройства».'
        : '') ||
      (spec.connected?.()
        ? player
          ? 'Сначала закройте окно ТВ.'
          : 'Перед сменой партии закройте лист игрока и окно ТВ, если они открыты.'
        : '');
    const unavailable =
      'Не удалось проверить записи. Оставили текущую партию. Проверьте доступ браузера к хранилищу.';
    let sending = false;
    let chosen;
    function refresh() {
      const reason = busy();
      find('[data-limit]').textContent = reason;
      if (submit) submit.disabled = !!reason || sending;
      list.querySelectorAll('button').forEach((b) => {
        b.disabled =
          sending ||
          !!reason ||
          (b.hasAttribute('aria-current') && !b.hasAttribute('aria-pressed'));
      });
    }
    area.addEventListener('refresh', refresh);
    find('[data-return]').onclick = spec.back;
    find('[data-manage]').onclick = () => window.TableBackup.open(spec);
    refresh();
    function report(text) {
      if (!area.isConnected || !d.open) return window.AtTable.tell(text);
      sending = false;
      refresh();
      message.textContent = text;
      d.scrollTop = 0;
    }
    function choose(i) {
      chosen = i;
      form.elements.title.placeholder = 'Партия ' + (i + 1);
      submit.textContent = 'Начать партию №' + (i + 1);
      list
        .querySelectorAll('[aria-pressed]')
        .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.party) === i)));
    }
    async function change(next, name) {
      if (sending) return;
      if (busy()) return refresh();
      sending = true;
      refresh();
      const commit = async () => {
        const saves = name && (await window.TableResume.occupied(spec.role));
        if (!area.isConnected || !d.open) return;
        if (name && used(spec, next, saves)) {
          report('Номер уже занят. Выберите другой свободный номер.');
          return show(saves);
        }
        const reason = slots.select(next, spec, {
          welcome: player || !!name,
          name,
          failed: report,
        });
        if (reason) report(reason);
      };
      try {
        if (name && navigator.locks)
          await navigator.locks.request('ltw:offline:start:' + spec.role, commit);
        else await commit();
      } catch {
        report(unavailable);
      }
    }
    if (form)
      form.onsubmit = (e) => {
        e.preventDefault();
        if (chosen !== undefined)
          void change(chosen, form.elements.title.value.trim() || form.elements.title.placeholder);
      };
    function show(saved) {
      const flags = Array.from({ length: 6 }, (_, i) => !!used(spec, i, saved));
      list.innerHTML = flags
        .map((taken, i) => {
          const here = i === slots.id;
          const label = here
            ? !taken && !player
              ? 'Сейчас · свободно'
              : 'Сейчас'
            : taken
              ? 'Продолжить'
              : player
                ? 'Выбрать'
                : 'Свободно';
          return `<button type="button" data-party="${i}" ${here ? 'aria-current="true"' : ''} ${!player && !taken ? 'aria-pressed="false"' : ''}>
          <strong>${i + 1}</strong><span>${esc(slots.nameFor(i))}<small>${label}${saved.includes(i) ? ' · копия' : ''}</small></span></button>`;
        })
        .join('');
      list.querySelectorAll('button').forEach((b, i) => {
        b.onclick = () => {
          if (player || flags[i]) return void change(i);
          choose(i);
          d.scrollTop = 0;
        };
      });
      if (!player) {
        const free = !flags[slots.id] ? slots.id : flags.indexOf(false);
        form.hidden = free < 0;
        hint.textContent =
          free < 0
            ? 'Все шесть номеров заняты. Продолжите одну из партий или начните в другом профиле браузера.'
            : 'Выберите свободный номер. Прежние записи сохранятся.';
        if (free >= 0) choose(free);
      }
      refresh();
    }
    window.TableResume.occupied(spec.role)
      .then(show)
      .catch(() => {
        list.textContent = '';
        report(unavailable);
      });
  }
  window.TableStart = { open };
})();
