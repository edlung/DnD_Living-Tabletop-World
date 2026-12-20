// A recovery point contains one role only. A child window inherits session
// storage, so keep these copies in the current window's own history entry.
(() => {
  const { valid, record } = window.TableBackup;
  const limit = 8;
  let capture,
    storage,
    points = [],
    temporary = false;
  function configure(spec, extensions) {
    storage = window.TableSlots.scope('ltw:offline:points:' + spec.role);
    try {
      const saved = history.state?.[storage];
      if (Array.isArray(saved))
        points = saved
          .filter(
            (p) =>
              typeof p?.copy === 'string' && typeof p.label === 'string' && Number.isFinite(p.at),
          )
          .slice(0, limit);
    } catch {
      temporary = true;
    }
    const extended = (data) => record(data) && Object.hasOwn(data, 'extras');
    const format = (data) =>
      extended(data)
        ? Math.max(
            3,
            spec.format?.(data) ?? 1,
            ...extensions.map(({ key, version = 3 }) => {
              if (!Object.hasOwn(data.extras ?? {}, key)) return 3;
              return typeof version === 'function' ? version(data.extras[key]) : version;
            }),
          )
        : (spec.format?.(data) ?? 1);
    function snapshot() {
      const data = spec.snapshot();
      const extras = {};
      for (const part of extensions) {
        const value = part.snapshot();
        if (value !== null) extras[part.key] = value;
      }
      if (Object.keys(extras).length) data.extras = extras;
      return data;
    }
    function updates(data) {
      valid(record(data));
      const { extras = {}, ...base } = data;
      if (extended(data)) {
        valid(
          record(extras) &&
            Object.keys(extras).length &&
            Object.keys(extras).every((k) => extensions.some((part) => part.key === k)),
        );
      }
      const plan = spec.updates(base, extras);
      for (const part of extensions) {
        const value = Object.hasOwn(extras, part.key) ? extras[part.key] : null;
        if (Object.hasOwn(extras, part.key))
          valid(value !== null && part.valid(value, base, extras));
        plan.push(part.entry(value));
      }
      return plan;
    }
    const describe = (data) =>
      [
        spec.describe(data),
        ...extensions.map((part) =>
          data.extras?.[part.key] ? part.describe(data.extras[part.key]) : '',
        ),
      ]
        .filter(Boolean)
        .join(' · ');
    const config = { ...spec, format, snapshot, updates, describe };
    capture = () => window.TableBackup.capture(config);
    return config;
  }
  // Take the snapshot before a mutation, add it to history only after success.
  function before(label) {
    if (!capture) return;
    try {
      const copy = capture();
      return (restoringDifferentCopy = false) => {
        try {
          // The active scene, encounter and selected hero change only on reload.
          if (!restoringDifferentCopy && capture() === copy) return;
        } catch {
          // Preserve the last known good state when storage becomes unavailable.
        }
        points = [{ at: Date.now(), label, copy }, ...points].slice(0, limit);
        try {
          history.replaceState({ ...history.state, [storage]: points }, '');
          temporary = false;
        } catch {
          temporary = true;
        }
      };
    } catch {
      return;
    }
  }
  function saving(key) {
    if (key.startsWith('decision-')) return before('Запись решения');
    if (key.startsWith('hp-')) return before('Здоровье героя');
    if (key.startsWith('kit-')) return before('Рюкзак и заметки');
    if (key === 'world') return before('Путь и решения команды');
    if (key === 'sheetDecisions') return before('Решения и последствия');
    if (key === 'sheetClues') return before('Улики и тайны');
    if (key === 'sheetContacts') return before('Знакомые и обещания');
    if (key === 'sheetChart') return before('Карта с диска');
    if (key === 'sheetPowers') return before('Способности героя');
    if (key === 'sheetAdventure')
      return before('Задания, время, погода, привалы, встречи и добыча');
    if (key === 'inventory')
      return before(
        'Герои, казна, время, погода, привалы, встречи, добыча, купцы, мастерская и снаряжение',
      );
    if (key === 'purse') return before('Общая казна');
    if (key === 'trail') return before('Дела, вечера и связи');
    if (key === 'bookmark') return before('Закладка');
  }
  function list(area, review, blocked) {
    const intro = document.createElement('p');
    intro.textContent = points.length
      ? 'Состояние до изменения. Можно проверить каждую копию перед заменой.'
      : 'Здесь появятся последние восемь изменений этой вкладки.';
    if (temporary) intro.textContent += ' Сейчас точки доступны только до перезагрузки.';
    area.append(intro);
    for (const point of points) {
      const button = document.createElement('button');
      button.className = 'paper-action';
      button.disabled = blocked;
      const date = new Date(point.at).toLocaleString('ru-RU');
      button.textContent = date + ' · ' + point.label;
      button.onclick = () => review({ name: button.textContent, size: 0, text: () => point.copy });
      area.append(button);
    }
  }
  window.TableVault = { configure, before, saving, list, latest: () => points[0]?.label };
})();
