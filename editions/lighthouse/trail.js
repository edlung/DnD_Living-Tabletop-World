// Choices are linked by the DM. Saving a note never decides a consequence.
(() => {
  const { esc, read, write, tell, exclusive } = window.AtTable;
  const { entry, fields, record } = window.TableBackup;
  const { pages, thumbs } = window.Lantern;
  const { people } = window.Lighthouse;
  const { decision } = window.TableReading;
  const key = 'trail';
  const drafts = window.TableDrafts.create(
    'evening',
    (i, d) =>
      pages[i] && typeof d?.note === 'string' && typeof d.task === 'string' && pages[d.scene],
  );
  const scene = (n) => Number.isInteger(n) && n >= 0 && n < pages.length;
  const text = (s, max) => typeof s === 'string' && s.length <= max && s.trim().length > 0;
  function valid(data) {
    if (!fields(data, ['tasks', 'nights', 'paths'])) return false;
    const { tasks, nights, paths } = data;
    return (
      Array.isArray(tasks) &&
      tasks.length <= 80 &&
      tasks.every(
        (t) =>
          fields(t, ['scene', 'text', 'done']) &&
          scene(t.scene) &&
          text(t.text, 200) &&
          typeof t.done === 'boolean',
      ) &&
      Array.isArray(nights) &&
      nights.length <= 60 &&
      nights.every(
        (n) =>
          fields(n, ['scene', 'summary', 'when']) &&
          scene(n.scene) &&
          text(n.summary, 1200) &&
          Number.isSafeInteger(n.when) &&
          n.when >= 0 &&
          n.when <= 8640000000000000,
      ) &&
      record(paths) &&
      Object.entries(paths).every(
        ([k, n]) =>
          scene(Number(k)) &&
          String(Number(k)) === k &&
          Number.isInteger(n) &&
          n >= 0 &&
          n < pages[k].chapter.consequences.length,
      )
    );
  }
  const extension = {
    key,
    valid,
    snapshot: () => read(key),
    entry: (data) => entry(key, data),
    describe: (data) =>
      'Вечеров ' +
      data.nights.length +
      ' · дел ' +
      data.tasks.length +
      ' · связей ' +
      Object.keys(data.paths).length,
  };
  const current = () => read(key) ?? { tasks: [], nights: [], paths: {} };
  function mount(area, frame, mode, visit) {
    let data = current();
    let person = '',
      recorded = false;
    if (!valid(data)) {
      area.textContent = 'Не удалось прочесть записи. Проверьте копию книги.';
      return;
    }
    const save = (change, after) => {
      void exclusive(() => {
        const latest = current();
        if (JSON.stringify(data) !== JSON.stringify(latest))
          return tell('В другом окне уже внесены изменения. Откройте раздел заново.');
        const next = change(latest);
        if (!valid(next)) return tell('Проверьте длину записи и количество дел.');
        if (!write(key, next)) return;
        data = next;
        after();
      });
    };
    const link = (index, title) =>
      `<button class="paper-action" data-visit="${index}">${esc(title ?? pages[index].page.title)} ↗</button>`;
    area.onclick = (e) => {
      const button = e.target.closest('[data-visit]');
      if (button) visit(Number(button.dataset.visit));
    };
    function evening() {
      area.innerHTML = `<div class="desk-grid"><section>
        <p>Вечера и дела видны только мастеру. Для игроков добавьте отдельную запись.</p><button class="paper-action" data-q-desk>Задания и журнал команды</button>
        <div data-nights></div>
        <form data-evening>
          <label>Чем закончился вечер<textarea required rows="4" maxlength="1200" placeholder="Что решила команда и с чего начать в следующий раз"></textarea></label>
          <label>Продолжить со сцены<select>${pages.map((f) => `<option value="${f.index}" ${f === frame ? 'selected' : ''}>${f.number} · ${esc(f.page.title)}</option>`).join('')}</select></label>
          <button class="solid">Завершить вечер</button>
        </form>
        <p>Итог сохранится в книге. Для переноса на другое устройство скачайте копию мастера.</p>
      </section><section>
        <h3>Дела · только мастеру</h3>
        <form data-task><label>Новое дело · ${esc(frame.page.title)}<input maxlength="200" required placeholder="Кому и что обещали"></label>
        <button class="subtle">Добавить дело</button></form><div data-tasks></div>
      </section></div>`;
      area.addEventListener('click', (e) => {
        const k = e.target.closest('button')?.dataset;
        if (!k) return;
        if ('qDesk' in k) window.QuestBook.open();
        if (k.qNight)
          window.QuestBook.open({
            op: 'note',
            kind: 'Итог вечера',
            text: data.nights[Number(k.qNight)].summary,
          });
        if (k.qCopy) window.QuestBook.open({ op: 'task', title: data.tasks[Number(k.qCopy)].text });
      });
      const done = area.querySelector('[data-evening]');
      const add = area.querySelector('[data-task]');
      const note = done.querySelector('textarea');
      const task = add.querySelector('input');
      const section = done.querySelector('select');
      const saved = drafts.get(frame.index);
      if (saved) {
        note.value = saved.note;
        task.value = saved.task;
        section.value = saved.scene;
      }
      function remember() {
        if (!note.value && !task.value) drafts.delete(frame.index);
        else drafts.set(frame.index, { note: note.value, task: task.value, scene: section.value });
      }
      note.oninput = task.oninput = section.onchange = remember;
      function nights() {
        const html = data.nights.map(
          (night, i) => `<article>
          <span class="fine">Вечер ${data.nights.length - i} · ${new Date(night.when).toLocaleDateString('ru-RU')}</span>
          <p>${esc(night.summary)}</p>
          <button class="paper-action" data-q-night="${i}">В журнал команды…</button>
          ${link(night.scene, 'Продолжить · ' + pages[night.scene].page.title)}</article>`,
        );
        area.querySelector('[data-nights]').innerHTML = html.length
          ? html[0] +
            (html.length > 1
              ? `<details><summary>Прошлые вечера · ${html.length - 1}</summary>${html.slice(1).join('')}</details>`
              : '')
          : '<h3>Первый вечер</h3>';
      }
      function tasks() {
        const list = area.querySelector('[data-tasks]');
        list.innerHTML =
          data.tasks
            .map(
              (t, i) => `<article class="task">
          <label><input type="checkbox" data-done="${i}" ${t.done ? 'checked' : ''}><span>${esc(t.text)}</span></label>
          ${link(t.scene)} <button class="paper-action" data-q-copy="${i}">В задания команды…</button> <button class="paper-action" data-remove-task="${i}">Удалить</button></article>`,
            )
            .join('') || '<p>Дел пока нет.</p>';
        list.querySelectorAll('[data-done]').forEach(
          (b) =>
            (b.onchange = () => {
              const i = Number(b.dataset.done);
              const checked = b.checked;
              b.checked = !checked;
              save((next) => {
                next.tasks[i].done = checked;
                return next;
              }, tasks);
            }),
        );
        list.querySelectorAll('[data-remove-task]').forEach(
          (b) =>
            (b.onclick = () => {
              if (window.confirm('Удалить дело из личного списка мастера?'))
                save((next) => {
                  next.tasks.splice(Number(b.dataset.removeTask), 1);
                  return next;
                }, tasks);
            }),
        );
      }
      done.onsubmit = (e) => {
        e.preventDefault();
        if (!note.value.trim()) return note.focus();
        if (
          data.nights.length === 60 &&
          !window.confirm('Сохранить новый итог вместо самого раннего вечера?')
        )
          return;
        const night = {
          summary: note.value.trim(),
          when: Date.now(),
          scene: Number(done.querySelector('select').value),
        };
        save(
          (next) => ({ ...next, nights: [night, ...next.nights].slice(0, 60) }),
          () => {
            if (note.value.trim() === night.summary) note.value = '';
            remember();
            nights();
            if (area.isConnected) area.closest('dialog').scrollTop = 0;
            tell('Вечер сохранён');
          },
        );
      };
      add.onsubmit = (e) => {
        e.preventDefault();
        if (!task.value.trim()) return task.focus();
        if (data.tasks.length >= 80)
          return tell('Уже 80 дел. Удалите выполненное, чтобы добавить новое.');
        const item = { scene: frame.index, text: task.value.trim(), done: false };
        save(
          (next) => ({ ...next, tasks: [item, ...next.tasks] }),
          () => {
            if (task.value.trim() === item.text) task.value = '';
            remember();
            tasks();
          },
        );
      };
      tasks();
      nights();
    }
    function story() {
      const cast = [...new Set(thumbs.flatMap((f) => f.chapter.people))];
      area.innerHTML = `<div class="ledger-tools"><label>Персонаж<select data-person-filter>
        <option value="">Все персонажи</option>${cast.map((id) => `<option value="${esc(id)}">${esc(people[id].name)}</option>`).join('')}</select></label>
        <label><input type="checkbox" data-recorded> С решениями или последствиями</label></div>
        <p>Выберите последствие главы для конкретной сцены. Связь видна только мастеру. Нажмите имя, чтобы увидеть все встречи с персонажем.</p>
        <div class="threads"></div>`;
      const list = area.querySelector('.threads');
      const picker = area.querySelector('[data-person-filter]');
      function draw() {
        const decisions = window.DecisionBook.links();
        list.innerHTML =
          thumbs
            .map((f) => {
              const chapter = f.chapter;
              if (person && !chapter.people.includes(person)) return '';
              const scenes = pages.filter(
                (s) =>
                  s.i === f.i &&
                  (!recorded ||
                    decisions.has(s.index) ||
                    decision(s.page).trim() ||
                    Object.hasOwn(data.paths, s.index)),
              );
              if (!scenes.length) return '';
              return `<article><div class="island-title"><img src="art/${f.art}.webp" alt=""><div>
            <span class="fine">${esc(f.number)} · ${esc(f.location)}</span><h3>${esc(chapter.title)}</h3></div></div>
            <div class="ledger-tools">${chapter.people.map((id) => `<button class="paper-action" data-cast-filter="${esc(id)}">${esc(people[id].name)}</button>`).join('')}</div>
            ${scenes
              .map((s) => {
                const consequence = chapter.consequences[data.paths[s.index]];
                const note = decision(s.page);
                return `<details ${s === frame || note || consequence ? 'open' : ''}><summary>${esc(s.page.title)}</summary>
              <p>${esc(note || (decisions.has(s.index) ? 'Решение открыто команде' : 'Решение пока не записано'))}</p>
              <label>Если<select data-path="${s.index}"><option value="">Не выбрано</option>${chapter.consequences.map((c, i) => `<option value="${i}" ${c === consequence ? 'selected' : ''}>${esc(c.if)}</option>`).join('')}</select></label>
              <p class="effect">${consequence ? '→ ' + esc(consequence.then) : ''}</p>
              ${link(s.index, 'К сцене')} ${decisions.button(s.index)}</details>`;
              })
              .join('')}</article>`;
            })
            .join('') || '<p>Нет записей с такими условиями.</p>';
        list.querySelectorAll('[data-path]').forEach(
          (select) =>
            (select.onchange = () => {
              const index = select.dataset.path;
              const value = select.value;
              select.value = String(data.paths[index] ?? '');
              save(
                (next) => {
                  if (value === '')
                    next.paths = Object.fromEntries(
                      Object.entries(next.paths).filter(([k]) => k !== index),
                    );
                  else next.paths[index] = Number(value);
                  return next;
                },
                () => {
                  select.value = value;
                  select.closest('details').querySelector('.effect').textContent =
                    value === '' ? '' : '→ ' + pages[index].chapter.consequences[value].then;
                },
              );
            }),
        );
        list.querySelectorAll('[data-cast-filter]').forEach(
          (b) =>
            (b.onclick = () => {
              picker.value = b.dataset.castFilter;
              picker.onchange();
              picker.focus();
            }),
        );
      }
      picker.onchange = () => {
        person = picker.value;
        draw();
      };
      area.querySelector('[data-recorded]').onchange = (e) => {
        recorded = e.target.checked;
        draw();
      };
      draw();
    }
    if (mode === 'story') story();
    else evening();
  }
  window.TableTrail = {
    mount,
    extension,
    todo: () => {
      const data = current();
      return valid(data) ? data.tasks.filter((t) => !t.done) : [];
    },
    pending: () => [...drafts.keys()],
    latest: () => {
      const data = current();
      return valid(data) ? data.nights[0] : null;
    },
  };
})();
