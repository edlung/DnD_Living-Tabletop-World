(() => {
  const find = (s) => document.querySelector(s);
  const input = find('input'),
    status = find('[role=status]'),
    submit = find('[type=submit]');
  const key = 'ltw:invitation';
  const code = location.hash.slice(1);
  if (code) history.replaceState(null, '', location.pathname);
  const go = (role) => location.replace(role + '.html');
  try {
    const ticket = JSON.parse(sessionStorage.getItem(key));
    if (['tv', 'player'].includes(ticket?.role)) {
      const back = find('[data-rejoin]');
      back.hidden = false;
      back.onclick = () => go(ticket.role);
    }
  } catch {
    /* explained on submit */
  }
  async function enter(e) {
    e?.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = 'Ищем стол…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5500);
    try {
      const r = await fetch('link', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', code: input.value }),
      });
      const data = await r.json();
      if (!data.token) {
        status.textContent =
          {
            slow: 'Слишком много попыток. Подождите полминуты.',
            screen: 'ТВ уже занято. Попросите мастера отключить прежний экран.',
            full: 'За столом нет свободных подключений.',
            closed: 'Стол пока закрыт. Попросите мастера открыть доступ в «Устройствах».',
          }[data.error] ?? 'Код не подошёл. Сверьте шесть цифр с мастером.';
        input.select();
        return;
      }
      try {
        sessionStorage.setItem(key, JSON.stringify(data));
      } catch {
        status.textContent = 'Разрешите браузеру хранить данные вкладки и повторите.';
        return;
      }
      go(data.role);
    } catch {
      status.textContent = 'Нет связи. Проверьте сеть Wi-Fi и повторите.';
    } finally {
      clearTimeout(timeout);
      submit.disabled = false;
    }
  }
  find('form').onsubmit = enter;
  if (/^\d{6}$/.test(code)) {
    input.value = code;
    void enter();
  }
})();
