// A draft belongs to this tab. A recorded trial and the DM's ending belong to
// this party. Publishing an ordinary ending updates its existing story link too.
(() => {
  const { projects, signals, stances } = window.CouncilStories;
  const { read, exclusive, tell } = window.AtTable;
  const { fields, entry, apply } = window.TableBackup;
  const trail = window.TableTrail.extension;
  const heroes = window.LighthouseHeroes;
  const ids = Object.keys(heroes);
  const end = window.Lantern.pages.filter((p) => p.chapter.key === 'lighthouse');
  const last = end.at(-1).index;
  const key = 'council';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const known = (obj, k) => typeof k === 'string' && Object.hasOwn(obj, k);
  const text = (v, max = 160) => typeof v === 'string' && v.length <= max;
  const blank = (plan) => ({
    plan,
    custom: '',
    seal: null,
    trial: null,
    voices: Object.fromEntries(ids.map((id) => [id, { stance: '', reason: '' }])),
    actions: [0, 1, 2].map(() => ({ actor: '', text: '' })),
  });
  const label = (d) => d.custom.trim() || projects[d.plan].label;
  function missing(d) {
    if (d.plan === 'custom' && !d.custom.trim()) return 'Назовите свой проект.';
    if (d.plan !== 'harbor') {
      if (!d.trial?.observed.trim()) return 'Выберите один сигнал и запишите, что заметили герои.';
      if (d.trial.response === null || (d.trial.response === 2 && !d.trial.other.trim()))
        return 'Завершите пробу или запишите собственное решение.';
    }
    const n = d.actions.findIndex((a) => !a.actor || !a.text.trim());
    return n < 0 ? '' : 'Действие ' + (n + 1) + ' · укажите героя и его поступок.';
  }
  function valid(d) {
    if (
      !fields(d, ['plan', 'custom', 'seal', 'voices', 'trial', 'actions']) ||
      !known(projects, d.plan) ||
      !text(d.custom, 80) ||
      (d.plan !== 'custom' && d.custom !== '') ||
      !fields(d.voices, ids) ||
      !ids.every((id) => {
        const v = d.voices[id];
        return fields(v, ['stance', 'reason']) && known(stances, v.stance) && text(v.reason);
      }) ||
      !Array.isArray(d.actions) ||
      d.actions.length !== 3 ||
      !d.actions.every(
        (a) =>
          fields(a, ['actor', 'text']) &&
          (a.actor === '' || known(heroes, a.actor)) &&
          text(a.text),
      )
    )
      return false;
    const t = d.trial;
    if (
      t !== null &&
      (d.plan === 'harbor' ||
        !fields(t, ['signal', 'observed', 'response', 'other']) ||
        !known(signals, t.signal) ||
        !text(t.observed) ||
        ![null, 0, 1, 2].includes(t.response) ||
        !text(t.other) ||
        (t.response !== 2 && t.other !== ''))
    )
      return false;
    return (
      d.seal === null ||
      ((d.plan === 'custom' ? d.seal === 'custom' : ['linked', 'existing'].includes(d.seal)) &&
        !missing(d))
    );
  }
  const drafts = window.TableDrafts.create(
    key,
    (id, d) =>
      id === key && valid(d?.value) && d.value.seal === null && (d.base === null || valid(d.base)),
  );
  const load = () => read(key);
  function saved() {
    const d = load();
    return valid(d) ? d : null;
  }
  function status(d, s = trail.snapshot()) {
    if (s !== null && !trail.valid(s)) return 'conflict';
    const choices = end.flatMap((p) =>
      Number.isInteger(s?.paths[p.index]) ? [s.paths[p.index]] : [],
    );
    if (choices.some((i) => i !== projects[d.plan].choice)) return 'conflict';
    if (d.seal && d.plan !== 'custom' && !choices.length) return 'conflict';
    return d.seal ? 'closed' : 'open';
  }
  function save(base, value, mode, after) {
    const before = trail.snapshot();
    if (mode === 'confirm' && (missing(value) || status(value, before) === 'conflict'))
      return tell('Сверьте действия и исход главы XI.');
    if (
      mode === 'confirm' &&
      !window.confirm(
        'Герои уже сделали эти ходы? Записать итог «' + label(value) + '» для эпилога?',
      )
    )
      return;
    if (
      mode === 'revise' &&
      !window.confirm(
        'Снова открыть план для правок? Исход, добавленный самим планом, будет снят. Существовавшие ранее связи останутся.',
      )
    )
      return;
    void exclusive(() => {
      const existing = load();
      const s = trail.snapshot();
      if (!same(existing, base) || !same(s, before))
        return tell('В другом окне изменились записи. Сверьте план заново.');
      if ((existing && !valid(existing)) || !valid(value) || (s !== null && !trail.valid(s)))
        return tell('Проверьте данные совета.');
      const data = structuredClone(value);
      const route = s ?? { paths: {}, tasks: [], nights: [] };
      const choice = projects[data.plan].choice;
      if (mode === 'confirm') {
        if (choice === null) data.seal = 'custom';
        else if (end.some((p) => route.paths[p.index] === choice)) data.seal = 'existing';
        else {
          route.paths[last] = choice;
          data.seal = 'linked';
        }
      } else if (mode === 'revise') {
        if (data.seal === 'linked' && route.paths[last] === choice)
          route.paths = Object.fromEntries(
            Object.entries(route.paths).filter(([k]) => k !== String(last)),
          );
        data.seal = null;
      }
      if (!valid(data) || !trail.valid(route)) return tell('Проверьте записи перед сохранением.');
      const changes = [entry(key, data)];
      if (!same(before?.paths ?? {}, route.paths)) changes.push(trail.entry(route));
      const done = window.TableVault.before(
        mode === 'confirm' ? 'Решение у Маяка' : 'Совет островов',
      );
      try {
        apply(changes);
      } catch (e) {
        return tell(
          e.message === 'rollback'
            ? 'Не удалось вернуть записи. Сверьте копию перед продолжением.'
            : 'Не удалось сохранить план. Прежние записи сохранены.',
        );
      }
      done?.();
      drafts.delete(key);
      after(data);
    });
  }
  function response(d) {
    const t = d.trial;
    if (!t || t.response === null) return null;
    return t.response === 2
      ? ['Свой способ', t.other, 'Какую цену вы заплатили и что теперь стало возможным?']
      : signals[t.signal].responses[t.response];
  }
  const extension = {
    key,
    version: 5,
    snapshot: load,
    valid,
    entry: (d) => entry(key, d),
    describe: (d) => 'Совет · ' + label(d) + (d.seal ? ' · итог записан' : ' · предложение'),
  };
  function describeChanges(d, put) {
    if (!d) return;
    put('План совета', extension.describe(d));
    for (const [id, v] of Object.entries(d.voices))
      put('Голос · ' + heroes[id].name, stances[v.stance] + ' · ' + v.reason);
    const t = d.trial;
    if (t)
      put(
        'Проба сигнала',
        [signals[t.signal].label, t.observed, ...(response(d)?.slice(0, 2) ?? [])].join(' · '),
      );
    d.actions.forEach((a, i) =>
      put(
        'Действие ' + (i + 1),
        [projects[d.plan].tasks[i], heroes[a.actor]?.name, a.text].filter(Boolean).join(' · '),
      ),
    );
  }
  window.TableCouncil = {
    ids,
    blank,
    label,
    missing,
    saved,
    status,
    save,
    response,
    extension,
    describeChanges,
    draft: () => drafts.get(key),
    remember: (base, value) => {
      if (same(base, value)) drafts.delete(key);
      else if (valid(value)) drafts.set(key, { base, value });
    },
    discard: () => drafts.delete(key),
  };
})();
