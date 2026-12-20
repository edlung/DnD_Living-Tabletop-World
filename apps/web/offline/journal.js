// Only the master loads this module. Drafts and conflict text never enter a backup.
(() => {
  const { el, esc, icon, panel, write, exclusive, watchSaved } = window.AtTable;
  const { decision } = window.TableReading;
  const L = window.Lantern;
  const drafts = window.TableDrafts.create(
    'journal',
    (key, d) =>
      window.Lantern.pages.some((f) => f.page.key === key) &&
      [d?.base, d?.value].every((s) => typeof s === 'string' && s.length <= 4000),
  );

  // Reflow only the current editing surface. Leave ordinary reading positions alone.
  function revealCaret(note) {
    const offset = note.selectionDirection === 'backward' ? note.selectionStart : note.selectionEnd;
    if (offset === 0) note.scrollTop = 0;
    else if (offset === note.value.length) note.scrollTop = note.scrollHeight;
    else {
      // Native controls do not expose a DOM range for the caret. Measure the
      // wrapped prefix with the field's actual font, width and padding.
      const style = window.getComputedStyle(note);
      const mirror = document.createElement('div');
      Object.assign(mirror.style, {
        position: 'absolute',
        visibility: 'hidden',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        width: note.clientWidth + 'px',
        boxSizing: 'border-box',
        font: style.font,
        lineHeight: style.lineHeight,
        padding: style.padding,
        letterSpacing: style.letterSpacing,
      });
      mirror.textContent = note.value.slice(0, offset) + '\u200b';
      document.body.append(mirror);
      note.scrollTop = mirror.offsetHeight - note.clientHeight * 0.65;
      mirror.remove();
    }
  }
  function revealEditor() {
    const note = document.activeElement;
    if (!note?.matches('.journal textarea, [data-decision] textarea')) return;
    requestAnimationFrame(() => {
      if (note !== document.activeElement) return;
      const scroll = note.closest('#page-body, dialog');
      const box = scroll.getBoundingClientRect();
      const keyboard = window.visualViewport;
      const bar = scroll.querySelector('.guide-tools,.panel-head');
      const top =
        Math.max(box.top, keyboard?.offsetTop ?? 0) +
        (bar && window.getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0);
      const bottom = Math.min(
        box.bottom,
        keyboard ? keyboard.offsetTop + keyboard.height : window.innerHeight,
      );
      const inset = keyboard?.scale === 1 ? Math.max(0, box.bottom - bottom) : 0;
      scroll.style.setProperty('--editor-inset', inset + 'px');
      const field = note.getBoundingClientRect();
      const end = note.form.querySelector('[type="submit"]').getBoundingClientRect().bottom;
      if (field.top < top || field.bottom > bottom || end > bottom) {
        scroll.scrollTop += Math.min(field.top - top - 4, Math.max(field.bottom, end) - bottom + 4);
      }
      revealCaret(note);
    });
  }
  window.addEventListener('resize', revealEditor);
  window.visualViewport?.addEventListener('resize', revealEditor);
  window.addEventListener('beforeunload', (event) => {
    if (drafts.size) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
  const editors = new WeakMap();
  watchSaved(() => editors.get(el('panel').querySelector('textarea'))?.());

  function bindDecision(container, page, onChange) {
    const note = container.querySelector('textarea');
    const feedback = container.querySelector('.save-status');
    const form = note.form;
    const submit = form.querySelector('[type="submit"]');
    const label = submit.innerHTML;
    const key = page.key;
    const stored = () => decision(page);
    let base = drafts.get(key)?.base ?? stored();
    let compared;
    const count = document.createElement('span');
    count.className = 'note-count';
    count.id = 'note-count';
    note.setAttribute('aria-describedby', 'note-count');
    form.querySelector('label').prepend(count);
    submit.insertAdjacentHTML(
      'afterend',
      '<button type="button" class="paper-action" data-revert hidden>Отменить правку</button>',
    );
    const revert = form.querySelector('[data-revert]');
    const conflict = document.createElement('section');
    conflict.dataset.conflict = '';
    conflict.hidden = true;
    conflict.innerHTML =
      '<strong>Сохранено в другом окне</strong><p></p><button type="button" class="paper-action" data-select-note>Выделить мой текст</button> <button type="button" class="paper-action" data-use-saved>Взять сохранённое</button> <button type="button" class="paper-action" data-use-mine>Заменить моим текстом</button>';
    feedback.after(conflict);
    const copy = conflict.querySelector('p');
    const mine = conflict.querySelector('[data-use-mine]');
    function controls() {
      const pending = drafts.has(key);
      const deleting = pending && !note.value.trim();
      submit.disabled = !conflict.hidden;
      revert.hidden = !pending || !conflict.hidden;
      revert.textContent = deleting ? 'Вернуть запись' : 'Отменить правку';
      const action = deleting ? 'Удалить запись' : label;
      if (submit.innerHTML !== action) submit.innerHTML = action;
      mine.textContent = deleting ? 'Удалить сохранённое' : 'Заменить моим текстом';
      count.textContent = note.value.length + ' / ' + note.maxLength;
      if (note.value.length >= note.maxLength - 200)
        count.textContent = 'Осталось ' + (note.maxLength - note.value.length);
      count.classList.toggle('near-limit', note.value.length >= note.maxLength - 200);
      onChange?.();
    }
    function clean(value, message) {
      drafts.delete(key);
      if (note.value !== value) note.value = value;
      base = value;
      conflict.hidden = true;
      feedback.textContent = message;
      controls();
    }
    function refresh() {
      if (!note.isConnected) return;
      const latest = stored();
      if (!drafts.has(key)) {
        if (base !== latest) clean(latest, 'Обновлено из другого окна');
        return;
      }
      if (latest === note.value.trim()) return clean(latest, 'Запись уже сохранена');
      const hide = latest === base;
      if (conflict.hidden === hide && (hide || compared === latest)) return;
      conflict.hidden = hide;
      compared = latest;
      copy.textContent = latest || 'Запись очищена';
      feedback.textContent = hide ? 'Черновик до закрытия окна' : 'Ваш черновик — в поле выше';
      controls();
    }
    editors.set(note, refresh);
    function dirty() {
      if (note.value.trim() === base.trim() && stored() === base) {
        drafts.delete(key);
        feedback.textContent = '';
        conflict.hidden = true;
      } else {
        if (drafts.get(key)?.value !== note.value) drafts.set(key, { base, value: note.value });
        feedback.textContent = !conflict.hidden
          ? 'Ваш черновик — в поле выше'
          : note.value.trim()
            ? 'Черновик до закрытия окна'
            : 'Удаление ещё не подтверждено';
        refresh();
      }
      controls();
    }
    note.value = drafts.get(key)?.value ?? base;
    if (drafts.has(key)) dirty();
    else controls();
    note.oninput = dirty;
    note.onfocus = revealEditor;
    note.onblur = () => note.closest('#page-body,dialog')?.style.removeProperty('--editor-inset');
    note.onpaste = (event) => {
      const pasted = event.clipboardData?.getData('text/plain').replace(/\r\n?/g, '\n') ?? '';
      if (
        note.value.length - (note.selectionEnd - note.selectionStart) + pasted.length >
        note.maxLength
      ) {
        event.preventDefault();
        feedback.textContent = 'Текст не вставлен. Сократите его до 4 000 знаков.';
      }
    };
    revert.onclick = () => {
      clean(stored(), 'Правка отменена');
      note.focus();
    };
    function save(expected) {
      const value = note.value;
      if (!drafts.has(key)) {
        refresh();
        feedback.textContent ||= 'Нет изменений';
        return;
      }
      if (!value.trim() && expected && !window.confirm('Удалить сохранённое решение этой сцены?'))
        return;
      const draft = drafts.get(key);
      void exclusive(() => {
        if (drafts.get(key) !== draft) return;
        const latest = stored();
        if (latest !== expected && latest !== value.trim()) {
          refresh();
          mine.focus();
          return;
        }
        if (!write('decision-' + key, value.trim())) {
          feedback.textContent = 'Не удалось сохранить. Черновик останется до перезагрузки окна.';
          return;
        }
        clean(value.trim(), value.trim() ? 'Запись сохранена' : 'Запись очищена');
      });
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      if (conflict.hidden) save(base);
    };
    mine.onclick = () => save(compared);
    conflict.querySelector('[data-select-note]').onclick = () => {
      note.focus();
      note.select();
    };
    conflict.querySelector('[data-use-saved]').onclick = () => {
      if (stored() !== compared) return refresh();
      clean(compared, 'Взята сохранённая запись');
      note.focus();
    };
  }
  function entry(f) {
    const draft = drafts.get(f.page.key);
    const value = draft?.value ?? decision(f.page);
    const text = value.trim();
    const state = draft ? (text ? 'Черновик' : 'Ожидает удаления') : 'Сохранено';
    const summary =
      text.length > 60 || text.includes('\n')
        ? `<details><summary><span>${esc(text.slice(0, 125))}</span><small>Читать целиком</small></summary><p>${esc(value)}</p></details>`
        : `<p>${esc(text || 'Сохранённая запись пока в журнале.')}</p>`;
    return `<section><span class="fine">Глава ${f.number} · ${state}</span>
       <button data-edit-note="${f.index}" class="paper-action">${esc(f.page.title)}${icon('arrow')}</button>${summary}</section>`;
  }
  function create(state, go) {
    function edit(index) {
      go(index);
      journal();
    }
    function backup(back = journal, latest = false, start = false) {
      const pending = L.pages.filter((f) => drafts.has(f.page.key));
      const evenings = window.TableTrail.pending().map((index) => ({
        label: 'Вечер или дело · ' + L.pages[index].page.title,
        edit: () => {
          go(index);
          window.TableTrail.openDraft?.();
        },
      }));
      if (window.TableCouncil.draft())
        evenings.unshift({
          label: 'Вернуться к плану совета',
          edit: () => window.TableCouncil.openDraft(),
        });
      window.bookBackup(pending, back, edit, latest, evenings, start);
    }
    function journal() {
      const { page, number, index } = state.page;
      const previous = L.pages.filter(
        (f) => f.index !== index && (drafts.has(f.page.key) || decision(f.page).trim()),
      );
      const d = panel(
        'Журнал мастера',
        `<div class="journal">
        <span class="fine">${icon('lock')} Только мастеру · Глава ${number}</span>
        <h3>${esc(page.title)}</h3>
        <form><label for="note">Решение группы и последствия</label>
        <textarea id="note" rows="5" maxlength="4000" placeholder="Что выбрали герои?"></textarea>
        <button type="submit" class="solid">${icon('quill')} Сохранить запись</button></form>
        <div role="status" class="save-status"></div>
        ${window.DecisionBook.button(index)}
        <button class="paper-action" data-q-journal>В журнал команды…</button>
        <button class="paper-action" data-backup>${icon('shelf')} Сохранения · Резервная копия</button>
        ${state.mark !== null ? `<button class="paper-action" data-jump>${icon('bookmark')} К закладке · ${esc(L.pages[state.mark].page.title)}</button>` : ''}
        ${previous.length ? '<h3>В других сценах</h3>' : ''}
        ${previous.map(entry).join('')}
        </div>`,
      );
      bindDecision(d, page);
      const shared = d.querySelector('[data-d-scene]');
      shared.onclick = () => window.DecisionBook.open(shared.dataset.dScene);
      d.querySelector('[data-q-journal]').onclick = () => {
        const text = d.querySelector('#note').value.trim();
        window.QuestBook.open(text ? { op: 'note', kind: 'Решение', text } : undefined);
      };
      d.querySelector('[data-backup]').onclick = () => backup();
      const bookmark = d.querySelector('[data-jump]');
      if (bookmark)
        bookmark.onclick = () => {
          d.close();
          go(state.mark);
        };
      d.querySelectorAll('[data-edit-note]').forEach(
        (b) => (b.onclick = () => edit(Number(b.dataset.editNote))),
      );
      d.scrollTop = 0;
      el('note').focus({ preventScroll: true });
    }
    el('panel').addEventListener('close', () => {
      if (drafts.size && !el('panel').open && el('throw').hidden)
        window.AtTable.tell(
          'Черновиков · ' + drafts.size + '. Сохраните их в журнале до закрытия окна.',
        );
    });
    return { journal, backup, bindDecision, drafts };
  }
  L.createJournal = create;
})();
