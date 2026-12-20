// Only the loopback book page includes this adapter.
(() => {
  const lan = window.TableLAN;
  let info,
    local,
    events,
    display,
    connected = false,
    back;
  const el = (s) => document.querySelector(s);
  const escape = (v) => window.AtTable.esc(v);
  const online = () => lan.active() && connected;
  const live = () => online() && !!display;
  const members = () => info?.players ?? [];
  const hp = (id) =>
    online() && members().some((p) => p.hero === id && p.online)
      ? window.BookLife.current(id)?.hp
      : null;
  function label(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }
  function refresh() {
    const launcher = el('[data-devices]');
    if (launcher)
      label(
        launcher,
        lan.active()
          ? online()
            ? 'Устройства · ' + members().filter((p) => p.online).length + ' / 3'
            : 'Устройства · нет связи'
          : 'Устройства',
      );
    const zone = el('[data-lan-devices]');
    if (!zone) return;
    const status = el('[data-lan-status]');
    label(
      status,
      online()
        ? 'Партия №' + (window.TableSlots.id + 1) + ' · Доступ открыт'
        : lan.active()
          ? 'Связь прервалась · Повторяем подключение'
          : 'Доступ закрыт',
    );
    if (!info || !lan.active()) return;
    const seat = (
      hero,
      label,
      state,
      on,
      taken,
    ) => `<li data-member="${hero}"><span>${escape(label)}<small>${escape(state)}</small></span>
     <button type="button" class="paper-action" data-release="${hero}" ${taken ? '' : 'hidden'}>${on ? 'Отключить' : 'Освободить'}</button></li>`;
    const list =
      Object.entries(window.LighthouseHeroes)
        .map(([id, h]) => {
          const p = members().find((m) => m.hero === id);
          const on = online() && p?.online;
          return seat(
            id,
            h.name,
            on
              ? 'На связи · Здоровье ' +
                  (hp(id) ?? '—') +
                  ' / ' +
                  window.GrowthStats.current(id).hp +
                  ' · Уровень ' +
                  (window.BookInventory.state()?.growth?.[id]?.level ?? 3)
              : p
                ? 'Нет связи · Место держим 5 минут'
                : 'Свободно',
            on,
            !!p,
          );
        })
        .join('') +
      seat(
        'tv',
        'Общий экран',
        live() ? 'На связи' : info.screen ? 'Ждём связи' : 'Не подключён',
        live(),
        info.screen,
      );
    const ul = el('[data-members]');
    if (ul && ul.dataset.last !== list) {
      ul.innerHTML = list;
      ul.dataset.last = list;
      ul.querySelectorAll('[data-release]').forEach(
        (button) =>
          (button.onclick = () => {
            if (
              window.confirm(
                'Отключить это устройство? Для возвращения потребуется заново войти по коду.',
              )
            )
              void lan.command({ action: 'drop', target: button.dataset.release });
          }),
      );
    }
  }
  function code(role) {
    const value = info.codes[role];
    const link = info.url + '#' + value;
    const qr = window.qrcode(0, 'M');
    qr.addData(link);
    qr.make();
    return `<article><h3>${role === 'tv' ? 'Телевизор' : 'Игроки'}</h3>
    <div aria-hidden="true">${qr.createSvgTag(4, 16)}</div>
    <strong data-code="${role}">${value}</strong>
    <button class="paper-action" data-copy-link="${role}">Скопировать ссылку</button></article>`;
  }
  function render() {
    const open = lan.active();
    const ready = open && info;
    const d = window.AtTable.panel(
      'Устройства',
      `<div class="lan-panel" data-lan-devices>
    <p data-lan-status role="status"></p>
    ${
      ready
        ? `<p>Подключитесь к одному Wi-Fi. Отсканируйте код своей роли или откройте <b data-guest-url>${escape(info.url)}</b> и введите шесть цифр.</p>
      <section class="lan-codes">${code('player')}${code('tv')}</section>
      <p hidden data-link-value></p><ul data-members></ul>`
        : `<p>Откройте доступ к партии №${window.TableSlots.id + 1}. У игроков будет один код, у ТВ другой. Игроки увидят время игры, погоду, привалы, усталость, общие припасы, события, сроки заданий, журнал приключений, общие решения и последствия, открытые улики и тайны, знакомых, обещания и открытые для команды отметки карты. Записи мастера останутся в книге. Во время игры оставьте книгу открытой.</p>
      <p>Используйте доверенный домашний Wi-Fi. Передача по локальной сети без шифрования. Для старых записей выберите «Сохранения» и откройте файл копии.</p>`
    }
    <p role="alert" data-lan-warning></p>
    <div class="party-actions">
      <button class="subtle" data-lan-back>Назад</button>
      <button class="${open ? 'subtle' : 'solid'}" data-sharing>${open ? 'Закрыть доступ' : 'Открыть доступ'}</button>
    </div></div>`,
    );
    d.scrollTop = 0;
    el('[data-lan-back]').onclick = back;
    el('[data-sharing]').onclick = async (e) => {
      const warning = el('[data-lan-warning]');
      if (open) {
        if (!window.confirm('Отключить все телефоны и ТВ? Коды перестанут действовать.')) return;
        const response = await lan.command({ action: 'leave' });
        if (!response?.left && lan.active())
          warning.textContent = 'Нет ответа. Повторите или остановите стол в окне запуска.';
        return;
      }
      if (local.active('tv') || local.active('player')) {
        warning.textContent = 'Сначала закройте уже открытые из книги окна ТВ и листа.';
        return;
      }
      e.currentTarget.disabled = true;
      try {
        await lan.begin(window.TableSlots.id);
        events.opening('tv');
        if (warning.isConnected) render();
      } catch {
        warning.textContent =
          'Не удалось открыть доступ. Проверьте окно запуска и другую вкладку мастера.';
        if (warning.isConnected) d.querySelector('[data-sharing]').disabled = false;
      }
    };
    d.querySelectorAll('[data-copy-link]').forEach(
      (button) =>
        (button.onclick = async () => {
          const link = info.url + '#' + info.codes[button.dataset.copyLink];
          try {
            await navigator.clipboard.writeText(link);
            button.textContent = 'Ссылка скопирована';
          } catch {
            const field = el('[data-link-value]');
            field.hidden = false;
            field.textContent = link;
          }
        }),
    );
    refresh();
  }
  function devices(returnTo) {
    back = returnTo ?? (() => el('#panel').close());
    render();
  }
  function update(data) {
    const before = display;
    const removed = info?.screen && !data.screen;
    const first = !info;
    info = data;
    window.BookInventory.accept(data.trade);
    window.ChartBook?.suggest(data.proposals);
    connected = true;
    display = data.display;
    if (display && (before !== display || data.renewed)) events.ready('tv', !!before);
    if (removed) events.closed('tv');
    if (removed || before !== display) events.changed();
    for (const { from, packet } of data.messages) events.message(from, packet);
    if (first && el('[data-lan-devices]')) render();
    else refresh();
  }
  function lost(final) {
    connected = false;
    window.ChartBook?.suggest([]);
    display = null;
    if (final) {
      info = null;
      events.closed('tv');
      if (el('[data-lan-devices]')) render();
    }
    events.changed();
    refresh();
  }
  function host(windows, handlers) {
    local = windows;
    events = handlers;
    lan.attach({
      update,
      lost,
      snapshot: () => ({
        ...window.BookInventory.snapshot(),
        strikes: window.StrikeBook.packet(),
        walks: window.MoveBook.packet(),
        actions: window.ActionBook.packet(),
        chart: window.ChartBook?.snapshot(),
      }),
    });
    return {
      active: (role) => (lan.active() ? role === 'tv' && live() : local.active(role)),
      bound: (role) => !lan.active() && local.bound(role),
      send: (role, packet) =>
        lan.active()
          ? online() && (role === 'tv' || packet.type === 'roll-status') && lan.send(packet)
          : local.send(role, packet),
      open(role) {
        if (!lan.active()) return local.open(role);
        if (role === 'player') {
          devices();
          return false;
        }
        if (live()) return true;
        if (!online() || info.screen) {
          window.AtTable.tell('Ждём подключения ТВ. Проверьте «Устройства».');
          return false;
        }
        window.open(info.url + '#' + info.codes.tv, '_blank', 'noopener');
        window.AtTable.tell(
          'Подключите ТВ по коду или в открытом окне. После подключения подтвердите показ.',
        );
        return false;
      },
      focus(role) {
        if (!lan.active()) return local.focus(role);
        window.AtTable.tell('ТВ подключено по Wi-Fi. Полный экран включается на самом ТВ.');
      },
    };
  }
  Object.assign(lan, {
    devices,
    host,
    hp,
    refreshDesk: refresh,
    onField: (id) => live() && members().some((p) => p.hero === id && p.online),
  });
})();
