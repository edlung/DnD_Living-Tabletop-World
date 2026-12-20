// Editors live in the current history entry only, scoped to one party and actor.
(() => {
  const { esc } = window.AtTable;
  const r = window.ContactRules,
    { actor } = window.QuestForm;
  const titles = { person: 'Знакомый', visit: 'Встреча', deal: 'Обещание' };
  const defaults = { tone: 'neutral', side: 'us' };
  function draft(op, row = {}) {
    return {
      op,
      type: 'contact',
      id: row.id ?? 0,
      rev: row.rev ?? 0,
      ...Object.fromEntries(r.content[op].map((k) => [k, row[k] ?? defaults[k] ?? ''])),
    };
  }
  const drafts = (key) =>
    window.TableDrafts.create(
      key,
      (who, d) =>
        (who === 'dm' || r.heroes.includes(who)) &&
        Object.hasOwn(titles, d?.op ?? '') &&
        Number.isSafeInteger(d.id) &&
        Number.isSafeInteger(d.rev) &&
        r.content[d.op].every((k) =>
          k === 'person' ? Number.isSafeInteger(d[k]) : typeof d[k] === 'string',
        ),
    );
  function select(name, label, items) {
    return `<label>${label}<select name="${name}">${Object.entries(items)
      .map(([k, s]) => `<option value="${esc(k)}">${esc(s)}</option>`)
      .join('')}</select></label>`;
  }
  const line = (name, label, max, hint, required = false) =>
    `<label>${label}<input name="${name}" placeholder="${hint}" maxlength="${max}" ${required ? 'required' : ''}></label>`;
  const memo = (name, label, max, hint, required = false) =>
    `<label>${label}<textarea rows="${required ? 4 : 2}" name="${name}" maxlength="${max}" placeholder="${hint}" ${required ? 'required' : ''}></textarea></label>`;
  function fields(d, privateNote) {
    if (d.op === 'person')
      return `${line('name', 'Имя', 80, 'Как зовут персонажа?', true)}
      ${line('place', 'Первая встреча', 100, 'Где встретились?')}
      <div class="contact-wide">${memo('about', 'Что о персонаже знает команда', 320, 'Чем занимается, как узнать или найти')}</div>
      ${select('tone', 'Отношение к команде', r.tones)}
      ${memo('why', 'Почему', 240, 'Что повлияло на отношение')}
      ${
        privateNote
          ? `<details class="contact-wide"><summary>Личная пометка мастера</summary>
      <p>${esc(privateNote.title)} · ${esc(privateNote.reason)}</p>
      <button type="button" data-c-copy class="paper-action">Вставить отношение и причину в черновик</button></details>`
          : ''
      }`;
    if (d.op === 'visit')
      return `<div class="contact-wide">${line('place', 'Место встречи', 100, 'Например, у причала')}
      ${memo('text', 'Что произошло', 500, 'Что узнали или изменили', true)}</div>`;
    return `${select('side', 'Кто обещал', { us: 'Мы обещали', them: 'Нам обещали' })}
      ${select('hero', 'С нашей стороны', Object.fromEntries(['', ...r.heroes].map((k) => [k, actor(k)])))}
      <div class="contact-wide">${memo('text', 'О чём договорились', 500, 'Например, вернуть фонарь', true)}${line('due', 'Срок или условие', 100, 'Например, до рассвета')}</div>`;
  }
  const simple = (d) => r.content[d.op].filter((k) => !['person', 'source'].includes(k));
  const describe = (v) =>
    simple(v)
      .map((k) =>
        k === 'hero'
          ? actor(v[k])
          : k === 'tone'
            ? r.tones[v[k]]
            : k === 'side'
              ? v.side === 'us'
                ? 'Мы обещали'
                : 'Нам обещали'
              : v[k],
      )
      .concat(r.states[v.state])
      .filter(Boolean)
      .join(' · ');
  function edit(box, io, d, { submit, back }) {
    const parent = r.find(io.read(), d.person),
      privateNote = d.source && io.privateNote?.(d.source);
    box.innerHTML = `<form class="contact-form" data-c-form>
      <div class="contact-line"><h3>${titles[d.op]}${parent ? ' · ' + esc(parent.name) : ''}</h3>
      <button type="button" class="paper-action" data-c-discard>${d.id ? 'Отменить правки' : 'Отменить'}</button></div>
      <p class="contact-hint">${io.local ? 'Запись останется в этой партии на устройстве.' : 'После сохранения запись увидят мастер и все игроки.'}</p>
      <div class="contact-fields">${fields(d, privateNote)}</div>
      <div data-c-conflict role="alert"></div>
      <div class="contact-tools"><button class="solid" data-c-save>${io.local ? 'Сохранить' : d.op === 'person' && !d.id ? 'Представить команде' : 'Сохранить для команды'}</button>
      ${d.id ? '<button class="paper-action" data-c-remove type="button">Удалить</button>' : ''}</div></form>`;
    const form = box.querySelector('form'),
      $ = (s) => form.querySelector(s);
    const field = (k) => form.elements.namedItem(k);
    const changed = () => io.drafts.set(io.by, { ...d });
    const fill = () => {
      for (const k of simple(d)) field(k).value = d[k];
    };
    fill();
    form.oninput = form.onchange = () => {
      for (const k of simple(d)) {
        field(k).setCustomValidity('');
        d[k] = field(k).value;
      }
      changed();
    };
    if (privateNote)
      $('[data-c-copy]').onclick = () => {
        if (
          (d.why || d.tone !== 'neutral') &&
          !window.confirm('Заменить отношение и причину в черновике?')
        )
          return;
        d.tone = privateNote.tone;
        d.why = privateNote.reason;
        fill();
        changed();
        field('why').focus();
      };
    $('[data-c-discard]').onclick = () => back(d);
    form.onsubmit = (e) => {
      e.preventDefault();
      const c = { ...d };
      for (const k of simple(d)) c[k] = field(k).value.trim();
      if (!r.command(c, io.manage)) {
        const input = field(d.op === 'person' ? 'name' : 'text');
        input.focus();
        input.setCustomValidity(!input.value.trim() ? 'Заполните поле.' : r.errors.contactInput);
        input.reportValidity();
        return;
      }
      changed();
      submit(c);
    };
    // Protect a card deletion against changes made to its children, too.
    const baseline = d.id && r.find(io.read(), d.id);
    let removeRev = baseline?.op === 'person' ? r.touch(io.read(), baseline) : d.rev;
    if (d.id)
      $('[data-c-remove]').onclick = () => {
        if (
          window.confirm(
            d.op === 'person'
              ? 'Удалить карточку со всеми встречами и обещаниями для всей партии?'
              : 'Удалить запись для всей партии?',
          )
        )
          submit({ type: 'contact', op: 'remove', id: d.id, rev: removeRev });
      };
    return function refresh(busy) {
      const now = io.read(),
        old = now && r.find(now, d.id);
      const missing = now && ((d.id && !old) || (d.person && !r.find(now, d.person)));
      const clash =
        old && (d.rev !== old.rev || (old.op === 'person' && removeRev !== r.touch(now, old)));
      const block = !!(busy || !now || !io.ready() || missing || clash);
      for (const b of form.querySelectorAll('[data-c-save],[data-c-remove]')) b.disabled = block;
      for (const input of form.querySelectorAll(
        'input,textarea,select,[data-c-discard],[data-c-copy]',
      ))
        input.disabled = busy;
      const note = $('[data-c-conflict]');
      note.innerHTML = missing
        ? r.errors.contactMissing
        : clash
          ? `<strong>${r.errors.contactStale}</strong><p>${esc(describe(old))}</p>
        <button class="paper-action" type="button" data-c-latest>Загрузить эту версию</button> <button type="button" class="paper-action" data-c-keep>Оставить мои правки</button>`
          : '';
      if (clash && !missing) {
        const resolve = (latest) => {
          if (latest) {
            Object.assign(d, draft(old.op, old));
            fill();
          }
          d.rev = old.rev;
          removeRev = old.op === 'person' ? r.touch(now, old) : old.rev;
          changed();
          refresh(false);
        };
        $('[data-c-latest]').onclick = () => resolve(true);
        $('[data-c-keep]').onclick = () => resolve(false);
      }
    };
  }
  window.ContactForm = { draft, drafts, edit, describe };
})();
