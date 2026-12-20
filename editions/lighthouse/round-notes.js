// A duration includes the current round. Rewinding a turn must also rewind
// the reminders, so derive their remaining time from the committed frame.
(() => {
  const { esc, tell } = window.AtTable;
  const { store } = window.EncounterHealth;
  const { record, fields } = window.TableBackup;
  const { fights } = window.Lighthouse;
  const key = window.TableSlots.scope('ltw:offline:durations:1');
  const drafts = window.TableDrafts.create(
    'round-notes',
    (id, d) =>
      Object.hasOwn(fights, id) &&
      fights[id].actors.some((a) => a.id === d?.participant) &&
      typeof d.effect === 'string' &&
      d.effect.length <= 100 &&
      typeof d.rounds === 'string' &&
      d.rounds.length <= 12,
  );
  function valid(data) {
    return (
      record(data) &&
      Object.keys(data).length > 0 &&
      Object.entries(data).every(
        ([id, list]) =>
          Object.hasOwn(fights, id) &&
          Array.isArray(list) &&
          list.length > 0 &&
          list.length <= 20 &&
          list.every(
            (r) =>
              fields(r, ['actor', 'text', 'first', 'rounds']) &&
              typeof r.actor === 'string' &&
              fights[id].actors.some((a) => a.id === r.actor) &&
              typeof r.text === 'string' &&
              r.text.trim() &&
              r.text.length <= 100 &&
              Number.isSafeInteger(r.first) &&
              r.first > 0 &&
              Number.isInteger(r.rounds) &&
              r.rounds > 0 &&
              r.rounds <= 99,
          ),
      )
    );
  }
  const snapshot = () => JSON.parse(store.getItem(key));
  const extension = {
    key: 'timers',
    version: 4,
    valid,
    snapshot,
    entry: (v) => [store, key, v],
    describe: (d) => 'Напоминаний · ' + Object.values(d).flat().length,
  };
  function current() {
    try {
      return snapshot() ?? {};
    } catch {
      return {};
    }
  }
  const actor = (id, r) => fights[id].actors.find((a) => a.id === r.actor);
  const remaining = (r, n) => r.rounds - (n - r.first);
  const label = (r, n) =>
    n < r.first
      ? 'С раунда ' + r.first
      : remaining(r, n) > 0
        ? 'Осталось раундов · ' + remaining(r, n)
        : 'Срок истёк';
  function describeChanges(data, put) {
    for (const [id, rows] of Object.entries(data ?? {}))
      rows.forEach((r, i) =>
        put(
          fights[id].title + ' · срок ' + (i + 1),
          actor(id, r).name + ' · ' + r.text + ' · ' + r.first + '–' + (r.first + r.rounds - 1),
        ),
      );
  }
  function commit(id, rows, why) {
    const d = Object.fromEntries(Object.entries(current()).filter(([k]) => k !== id));
    if (rows.length) d[id] = rows;
    const done = why && window.TableVault.before(why);
    try {
      if (Object.keys(d).length) {
        if (!valid(d)) return false;
        store.setItem(key, JSON.stringify(d));
      } else if (store.getItem(key)) store.removeItem(key);
      done?.();
      return true;
    } catch {
      tell('Не удалось сохранить сроки. Проверьте доступность истории вкладки.');
      return false;
    }
  }
  const active = (id, frame, person) =>
    (current()[id] ?? []).filter(
      (r) => r.actor === person && r.first <= frame.round && remaining(r, frame.round) > 0,
    );
  const expired = (id, frame) =>
    (current()[id] ?? []).filter((r) => remaining(r, frame.round) === 0);
  function mount(host, id, frame, refresh) {
    const open = host.dataset.fight === id && host.querySelector('details')?.open;
    const rows = current()[id] ?? [];
    const actors = fights[id].actors;
    const { turn, round } = frame;
    const focus = actors[turn];
    host.dataset.fight = id;
    host.innerHTML = `<div class="round-note" role="status"><b>Раунд ${round} · ${esc(focus.name)}</b>
     ${active(id, frame, focus.id)
       .map((r) => `<p>${esc(r.text)} · ${label(r, round)}</p>`)
       .join('')}
     ${expired(id, frame)
       .map((r) => `<p>Истекло · ${esc(actor(id, r).name)} · ${esc(r.text)}</p>`)
       .join('')}</div>
     <details ${open ? 'open' : ''}><summary>Сроки и напоминания · ${rows.length}</summary>
       <p>Первым считается текущий раунд. При возврате хода отсчёт вернётся вместе с ним. Действие состояния определяет мастер.</p>
       ${rows
         .map(
           (r, i) => `<div class="timed"><strong>${esc(actor(id, r).name)}</strong> · ${esc(r.text)}
        <p>${label(r, round)} · Раунды ${r.first}–${r.first + r.rounds - 1}</p>
        <button class="paper-action" data-end-effect="${i}">Снять</button></div>`,
         )
         .join('')}
       <form data-add-effect>
         <label>Участник<select name="participant">${actors.map((a) => `<option value="${esc(a.id)}" ${a === focus ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>
         <label>Условие или напоминание<input name="effect" maxlength="100" required placeholder="Например, поддержка союзника"></label>
         <label>Раундов<input name="rounds" type="number" min="1" max="99" value="1" required></label>
         <button class="subtle">Добавить с раунда ${round}</button></form>
         <button class="paper-action" data-discard-effect hidden>Сбросить черновик</button></details>`;
    const form = host.querySelector('form');
    const draft = drafts.get(id);
    const discard = host.querySelector('[data-discard-effect]');
    discard.hidden = !draft;
    discard.onclick = () => {
      drafts.delete(id);
      mount(host, id, frame, refresh);
      host.querySelector('[name=effect]').focus();
    };
    if (draft) {
      for (const name of ['participant', 'effect', 'rounds'])
        form.elements[name].value = draft[name];
    }
    form.oninput = form.onchange = () => {
      const { effect, rounds, participant } = form.elements;
      if (!effect.value && rounds.value === '1' && participant.value === focus.id)
        drafts.delete(id);
      else
        drafts.set(id, {
          participant: participant.value,
          effect: effect.value,
          rounds: rounds.value,
        });
      discard.hidden = !drafts.has(id);
    };
    function save(next, added = false) {
      if (!commit(id, next, 'Срок состояния')) return;
      if (added) drafts.delete(id);
      mount(host, id, frame, refresh);
      refresh();
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      const { effect, rounds, participant } = form.elements;
      if (!effect.value.trim()) return effect.focus();
      if (rows.length >= 20) return tell('Снимите одно из 20 напоминаний.');
      save(
        [
          ...rows,
          {
            actor: participant.value,
            text: effect.value.trim(),
            first: round,
            rounds: rounds.valueAsNumber,
          },
        ],
        true,
      );
    };
    host
      .querySelectorAll('[data-end-effect]')
      .forEach(
        (b) => (b.onclick = () => save(rows.filter((_, i) => i !== Number(b.dataset.endEffect)))),
      );
  }
  window.RoundNotes = {
    extension,
    describeChanges,
    active,
    expired,
    remaining,
    mount,
    pending: () =>
      Array.from(drafts.keys(), (id) => ({
        label: 'Напоминание · ' + fights[id].title,
        edit: () => window.bookBackup.fight(id, true),
      })),
    changed: (id) => !!current()[id],
    forget: (id) => drafts.delete(id),
  };
})();
