// Store unfinished text per role, hero, party and tab. Never include source
// options, private previews or the other side of a conflict in a draft.
(() => {
  const { esc } = window.AtTable,
    r = window.DecisionRules;
  const { actor, owners } = window.QuestForm;
  const fields = ['text', 'who', 'place', 'kind', 'ref'];
  function draft(v = {}, parent) {
    return {
      type: 'decision',
      op: 'write',
      id: v.id ?? 0,
      rev: v.rev ?? 0,
      parent: v.parent ?? parent?.id ?? 0,
      base: parent?.rev ?? 0,
      kind: v.kind ?? 'decision',
      who: v.who ?? '',
      place: v.place ?? '',
      text: v.text ?? '',
      ref: v.ref ?? '',
    };
  }
  const drafts = (key) =>
    window.TableDrafts.create(
      key,
      (by, v) =>
        (by === 'dm' || r.heroes.includes(by)) &&
        v?.type === 'decision' &&
        v.op === 'write' &&
        fields.every((k) => typeof v[k] === 'string') &&
        Object.hasOwn(r.kinds, v.kind) &&
        ['parent', 'base', 'id', 'rev'].every((k) => Number.isSafeInteger(v[k]) && v[k] >= 0),
    );
  const prompt = {
    decision: 'Что выбрала команда и почему?',
    effect: 'Что изменилось после этого выбора?',
    impact: 'Как прежний выбор повлиял на дальнейшие события?',
  };
  const example = {
    decision: 'Например, пошли короткой дорогой.',
    effect: 'Например, успели к поезду до заката.',
    impact: 'Например, в пути познакомились с будущим проводником.',
  };
  function edit(main, io, d, { cancel, replace, submit }) {
    const data = io.read(),
      old = r.find(data, d.id),
      child = !!d.parent;
    const accepting = old && !old.confirmed && io.manage;
    const label = io.local
      ? 'Сохранить'
      : accepting
        ? 'Подтвердить для команды'
        : d.id
          ? 'Сохранить изменения'
          : io.manage
            ? 'Открыть команде'
            : 'Предложить команде';
    const canLink = io.options && !child;
    main.innerHTML = `<form data-d-form class="i-editor">
      <div class="i-line"><h3>${accepting ? 'Сверить предложение' : d.id ? 'Изменить запись' : child ? 'Добавить к решению' : 'Новое решение'}</h3><button type="button" class="paper-action" data-d-cancel>Отмена</button></div>
      <p class="i-info">${io.local ? 'Эту запись увидят на этом устройстве.' : io.manage ? 'После сохранения запись увидит вся команда.' : 'Предложение увидит вся команда. Его проверит мастер.'}</p>
      ${
        child
          ? `<div class="d-parent" data-d-parent></div>
        <label>Что добавить<select name="kind"><option value="effect">Последствие</option><option value="impact">Влияние на сюжет</option></select></label>`
          : ''
      }
      ${canLink ? `<label>Сцена · только мастеру<select name="ref"><option value="">Без привязки</option>${io.options(data, d.ref, true)}</select></label>` : ''}
      ${io.source ? '<div data-d-material></div>' : ''}
      <label><span data-d-prompt></span><textarea rows="4" maxlength="${child ? 1200 : 4000}" name="text" required></textarea></label>
      <div class="i-pair"><label>${child ? 'Кого касается' : 'Кто решил'}<select name="who">${owners}</select></label>
      <label>Где или когда<input name="place" maxlength="120" placeholder="Необязательно"></label></div>
      <div role="alert" data-d-error></div>
      <div class="i-tools"><button class="solid" data-d-save>${label}</button>${d.id ? '<button type="button" class="paper-action" data-d-remove>Удалить</button>' : ''}</div>
    </form>`;
    const $ = (s) => main.querySelector(s),
      form = $('[data-d-form]'),
      get = (k) => form.elements.namedItem(k);
    const save = () => io.drafts.set(io.by, { ...d });
    for (const k of fields) if (get(k)) get(k).value = d[k];
    function material() {
      $('[data-d-prompt]').textContent = prompt[d.kind];
      get('text').placeholder = example[d.kind];
      if (!io.source) return;
      const box = $('[data-d-material]');
      const src = io.source(child ? r.find(io.read(), d.parent)?.ref : d.ref);
      if (!src) {
        box.innerHTML = '';
        return;
      }
      const entries = src[d.kind].filter(([, text]) => text);
      box.innerHTML = `<details class="i-private"><summary>Из книги · только мастеру</summary>
        <strong>${esc(src.title)}</strong>
        <p>${esc(src.guidance)}</p>
        ${
          entries
            .map(
              ([title, text], i) => `<p><b>${esc(title)}</b></p><p>${esc(text)}</p>
        <button type="button" class="paper-action" data-d-copy="${i}">Вставить в черновик</button>`,
            )
            .join('') || '<p>Подходящей записи пока нет. Можно написать свою.</p>'
        }</details>`;
      box.querySelectorAll('[data-d-copy]').forEach(
        (b) =>
          (b.onclick = () => {
            const value = entries[Number(b.dataset.dCopy)][1]
              .replaceAll('\t', ' ')
              .replaceAll('\r', '');
            if (
              get('text').value.trim() &&
              !window.confirm('Заменить текст в черновике выбранной записью?')
            )
              return;
            get('text').value = value;
            get('text').dispatchEvent(new Event('input', { bubbles: true }));
            get('text').focus();
          }),
      );
    }
    material();
    form.oninput = form.onchange = () => {
      const before = [d.ref, d.kind].join('/');
      for (const k of fields) if (get(k)) d[k] = get(k).value;
      get('text').setCustomValidity('');
      save();
      if (before !== [d.ref, d.kind].join('/')) material();
    };
    $('[data-d-cancel]').onclick = cancel;
    if (old)
      $('[data-d-remove]').onclick = () => {
        if (
          window.confirm(
            io.local ? 'Удалить эту запись с устройства?' : 'Удалить запись для всей команды?',
          )
        )
          submit({ type: 'decision', op: 'remove', id: d.id, rev: d.rev });
      };
    form.onsubmit = (e) => {
      e.preventDefault();
      const cmd = {
        ...d,
        text: d.text.trim().replaceAll('\t', ' '),
        place: d.place.trim().replaceAll('\t', ' '),
      };
      if (!r.command(cmd, io.manage)) {
        get('text').setCustomValidity(!cmd.text ? 'Введите текст.' : r.errors.decisionInput);
        get('text').reportValidity();
        return;
      }
      save();
      submit(cmd);
    };
    function refresh(busy) {
      const now = io.read(),
        row = now && r.find(now, d.id),
        root = now && r.find(now, d.parent);
      if (child && root) $('[data-d-parent]').textContent = 'Решение · ' + root.text;
      const stale = row && row.rev !== d.rev;
      const moved = root && root.rev !== d.base;
      const error = $('[data-d-error]');
      const blocked = !now
        ? ''
        : (d.id && !row) || (child && !root)
          ? 'decisionGone'
          : row && !r.canEdit(row, io.by, io.local)
            ? 'decisionAccess'
            : root?.closed || row?.closed
              ? 'decisionClosed'
              : '';
      const lock = !!(busy || !now || blocked || moved || stale || !io.ready());
      error.innerHTML = blocked
        ? r.errors[blocked]
        : busy
          ? ''
          : stale
            ? `<b>${r.errors.decisionStale}</b><p>${esc([r.kinds[row.kind], actor(row.who), row.place, row.text].filter(Boolean).join(' · '))}</p>
        <div class="i-tools"><button type="button" class="paper-action" data-d-latest>Загрузить эту версию</button><button type="button" class="paper-action" data-d-keep>Оставить мои правки</button></div>`
            : moved
              ? `<b>${r.errors.decisionParent}</b><p>${esc(root.text)}</p><button type="button" class="paper-action" data-d-keep>Связать с обновлённым решением</button>`
              : '';
      if ($('[data-d-latest]')) $('[data-d-latest]').onclick = () => replace(draft(row, root));
      if ($('[data-d-keep]'))
        $('[data-d-keep]').onclick = () => {
          if (stale) d.rev = row.rev;
          else d.base = root.rev;
          save();
          refresh(false);
        };
      for (const el of form.querySelectorAll('button,select,input,textarea')) el.disabled = !!busy;
      $('[data-d-save]').disabled = lock;
      if ($('[data-d-remove]')) $('[data-d-remove]').disabled = lock;
    }
    return refresh;
  }
  window.DecisionForm = { draft, drafts, edit };
})();
