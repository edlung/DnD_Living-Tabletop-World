// The draft stores only what is in the public editor. Private manuscript
// text below it must be copied deliberately before a second, separate save.
(() => {
  const { esc } = window.AtTable,
    r = window.ClueRules;
  function draft(v, solve = false) {
    return {
      type: 'clue',
      op: solve ? 'solve' : 'write',
      id: v.id ?? 0,
      rev: v.rev ?? 0,
      ref: v.ref ?? '',
      kind: v.kind,
      title: v.title ?? '',
      place: v.place ?? '',
      text: v.text ?? '',
      links: [...(v.links ?? [])],
      answer: v.answer ?? '',
    };
  }
  const drafts = (key) =>
    window.TableDrafts.create(
      key,
      (who, d) =>
        (who === 'dm' || r.heroes.includes(who)) &&
        d?.type === 'clue' &&
        ['write', 'solve'].includes(d.op) &&
        Number.isSafeInteger(d.id) &&
        Number.isSafeInteger(d.rev) &&
        typeof d.kind === 'string' &&
        Object.hasOwn(r.kinds, d.kind) &&
        ['title', 'place', 'text', 'answer', 'ref'].every((k) => typeof d[k] === 'string') &&
        Array.isArray(d.links) &&
        d.links.length <= 24 &&
        d.links.every(Number.isSafeInteger),
    );
  const options = (d, io) => {
    const available = Object.keys(r.kinds).filter((k) =>
      d.id
        ? k === d.kind || (r.playerKind(d.kind) && (r.playerKind(k) || (io.manage && k === 'clue')))
        : io.manage || r.playerKind(k),
    );
    return d.ref || available.length === 1
      ? `<strong>${r.kinds[d.kind]}</strong>`
      : `<label>Вид записи<select name="kind">${available.map((k) => `<option value="${k}">${r.kinds[k]}</option>`).join('')}</select></label>`;
  };
  const hint = {
    clue: 'Что нашли и что уже известно героям',
    note: 'Что заметили или услышали',
    mystery: 'Что нужно выяснить? Ответ откроется отдельно.',
    hint: 'Что поможет продвинуться дальше',
    theory: 'Как вы объясняете находку?',
  };
  function command(d) {
    const base = { type: 'clue', op: d.op, id: d.id, rev: d.rev };
    if (d.op === 'solve') return { ...base, answer: d.answer.trim() };
    return {
      ...base,
      kind: d.kind,
      title: d.title.trim(),
      place: d.place.trim(),
      text: d.text.trim(),
      links: d.links,
      ref: d.ref,
    };
  }
  function edit(box, io, d, { submit, cancel, replace }) {
    const solve = d.op === 'solve',
      privateText = io.privateText?.(d.ref);
    const title = solve ? 'Ответ · ' + d.title : d.id ? 'Исправить запись' : 'Новая запись';
    const canCopy = privateText && (solve || d.kind === 'clue');
    box.innerHTML = `<form class="i-editor" data-i-form>
      <div class="i-line"><h3>${esc(title)}</h3><button type="button" data-i-cancel class="paper-action">Отменить</button></div>
      <p class="i-info">${io.local ? 'Запись останется в этой партии на устройстве.' : solve ? 'Сохранённую разгадку увидят все игроки.' : 'После сохранения текст увидит вся команда.'}</p>
      ${
        solve
          ? `<p>${esc(d.text)}</p><label>Что удалось выяснить<textarea name="answer" required maxlength="900" rows="4" placeholder="Запишите подтверждённый ответ"></textarea></label>`
          : `<div class="i-pair">${options(d, io)}
        <label>Где или от кого<input name="place" maxlength="120" placeholder="Место или источник"></label></div>
        <label data-i-title>Название<input name="title" maxlength="120" required placeholder="Назовите находку или вопрос"></label>
        <label>Подробности<textarea rows="4" name="text" maxlength="900"></textarea></label>
        <div data-i-links></div>`
      }
      ${
        canCopy
          ? `<details class="i-private"><summary>${solve ? 'Ответ из книги' : 'Вывод из книги'} · только мастеру</summary>
        <p>${esc(privateText)}</p><button class="paper-action" type="button" data-i-copy>${solve ? 'Вставить ответ в черновик' : 'Добавить вывод в черновик'}</button></details>`
          : ''
      }
      <div role="alert" data-i-error></div>
      <div class="i-tools"><button class="solid" data-i-save>${io.local ? 'Сохранить' : solve ? 'Раскрыть команде' : d.id ? 'Сохранить изменения' : io.manage ? 'Открыть команде' : 'Поделиться с командой'}</button>
        ${!solve && d.id ? '<button type="button" class="paper-action" data-i-remove>Удалить</button>' : ''}</div></form>`;
    const form = box.querySelector('form'),
      $ = (s) => form.querySelector(s);
    const field = (k) => form.elements.namedItem(k);
    const fields = solve ? ['answer'] : ['kind', 'title', 'place', 'text'].filter((k) => field(k));
    const keep = () => io.drafts.set(io.by, { ...d, links: [...d.links] });
    const fill = () => {
      for (const key of fields) field(key).value = d[key];
      if (!solve) field('text').placeholder = hint[d.kind];
    };
    fill();
    form.oninput = form.onchange = () => {
      for (const k of fields) {
        d[k] = field(k).value;
        field(k).setCustomValidity('');
      }
      if (!solve) field('text').placeholder = hint[d.kind];
      keep();
    };
    if (canCopy)
      $('[data-i-copy]').onclick = () => {
        const input = field(solve ? 'answer' : 'text');
        if (
          solve &&
          input.value &&
          input.value !== privateText &&
          !window.confirm('Заменить ответ в черновике?')
        )
          return;
        if (!solve && input.value.includes(privateText)) return input.focus();
        const next = solve
          ? privateText
          : [input.value.trim(), privateText].filter(Boolean).join('\n');
        if (next.length > 900) {
          input.focus();
          input.setCustomValidity('Сократите текст перед вставкой.');
          input.reportValidity();
          return;
        }
        input.value = next;
        form.oninput();
        input.focus();
      };
    $('[data-i-cancel]').onclick = () => cancel(d);
    if ($('[data-i-remove]'))
      $('[data-i-remove]').onclick = () => {
        if (
          window.confirm(
            'Удалить запись и связи с ней для всей партии? Остальные записи сохранятся.',
          )
        )
          submit({ type: 'clue', op: 'remove', id: d.id, rev: d.rev });
      };
    form.onsubmit = (e) => {
      e.preventDefault();
      const c = command(d);
      if (!r.command(c, io.manage) || (solve && !c.answer)) {
        const input = field(solve ? 'answer' : 'title');
        input.setCustomValidity(!input.value.trim() ? 'Заполните поле.' : r.errors.clueInput);
        input.reportValidity();
        return;
      }
      keep();
      submit(c);
    };
    let last;
    function connections(data) {
      if (solve || !data || last === data.seq) return;
      last = data.seq;
      const links = $('[data-i-links]');
      const others = data.rows.filter(
        (row) => row.id !== d.id && !d.links.includes(row.id) && !row.links.includes(d.id),
      );
      const missing = d.links.some((id) => !r.find(data, id));
      links.innerHTML = `<div class="i-tools">${d.links.map((id) => `<button type="button" class="paper-action" data-i-unlink="${id}">${esc(r.find(data, id)?.title ?? 'Запись удалена')} ×</button>`).join('')}</div>
      ${missing ? `<p>${r.errors.clueLink} Нажмите ×.</p>` : ''}
      ${others.length ? `<label>Связать с записью<select data-i-add-link ${d.links.length >= 24 ? 'disabled' : ''}><option value="">${d.links.length >= 24 ? 'До 24 связей' : 'Выберите запись…'}</option>${others.map((v) => `<option value="${v.id}">${r.kinds[v.kind]} · ${esc(v.title)}${v.place ? ' · ' + esc(v.place) : ''}</option>`).join('')}</select></label>` : ''}`;
      if ($('[data-i-add-link]'))
        $('[data-i-add-link]').onchange = (e) => {
          if (!e.target.value) return;
          d.links.push(Number(e.target.value));
          last = null;
          keep();
          refresh(false);
        };
      links.querySelectorAll('[data-i-unlink]').forEach(
        (b) =>
          (b.onclick = () => {
            d.links = d.links.filter((id) => id !== Number(b.dataset.iUnlink));
            last = null;
            keep();
            refresh(false);
          }),
      );
    }
    function refresh(busy) {
      const data = io.read(),
        row = data && r.find(data, d.id);
      const missing = !!(data && d.id && !row),
        clash = row && row.rev !== d.rev;
      connections(data);
      const invalidLink = !solve && data && d.links.some((id) => !r.find(data, id));
      const error = $('[data-i-error]');
      const allowed = !row || r.canEdit(row, io.by, io.local);
      error.innerHTML = missing
        ? r.errors.clueGone
        : !allowed
          ? r.errors.clueAccess
          : clash && !busy
            ? `<b>${r.errors.clueStale}</b><p>${esc([row.title, row.place, row.text, row.answer, ...row.links.map((id) => r.find(data, id)?.title)].filter(Boolean).join(' · '))}</p>
        <div class="i-tools"><button type="button" class="paper-action" data-i-latest>Загрузить эту версию</button>
        ${row.kind === d.kind ? '<button type="button" class="paper-action" data-i-keep>Оставить мои правки</button>' : ''}</div>`
            : '';
      if ($('[data-i-latest]')) $('[data-i-latest]').onclick = () => replace(draft(row, solve));
      if ($('[data-i-keep]'))
        $('[data-i-keep]').onclick = () => {
          d.rev = row.rev;
          keep();
          refresh(false);
        };
      const block = !!(busy || missing || clash || !allowed || !data || !io.ready());
      $('[data-i-save]').disabled = block || !!invalidLink;
      if ($('[data-i-remove]')) $('[data-i-remove]').disabled = block;
      form
        .querySelectorAll('input,textarea,select,[data-i-unlink],[data-i-cancel],[data-i-copy]')
        .forEach((el) => {
          el.disabled = busy || (el.hasAttribute('data-i-add-link') && d.links.length >= 24);
        });
    }
    return refresh;
  }
  window.ClueForm = { draft, drafts, edit };
})();
