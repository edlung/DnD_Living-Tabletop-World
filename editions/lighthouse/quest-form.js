// Keep unfinished text in the current tab, never in the network snapshot.
(() => {
  const r = window.QuestRules,
    { esc } = window.AtTable;
  const actor = (id) =>
    id === 'dm' ? 'Мастер' : id ? window.LighthouseHeroes[id].name.split(' ')[0] : 'Вся команда';
  const empty = (op) => ({
    op,
    id: 0,
    rev: 0,
    title: '',
    owner: '',
    goals: '',
    kind: r.kinds[0],
    text: '',
    task: 0,
  });
  function edit(item) {
    const task = !!item.steps;
    return {
      ...empty(task ? 'task' : 'note'),
      id: item.id,
      rev: item.rev,
      ...(task
        ? { title: item.title, owner: item.owner, goals: r.targets(item).join('\n') }
        : { text: item.text, kind: item.kind, task: item.task }),
    };
  }
  function drafts(key) {
    return window.TableDrafts.create(
      key,
      (who, d) =>
        (who === 'dm' || r.heroes.includes(who)) &&
        ['task', 'note'].includes(d?.op) &&
        ['id', 'rev', 'task'].every((k) => Number.isSafeInteger(d[k]) && d[k] >= 0) &&
        ['title', 'goals', 'text', 'owner', 'kind'].every((k) => typeof d[k] === 'string'),
    );
  }
  const options = (items) =>
    items.map(([id, name]) => `<option value="${id}">${esc(name)}</option>`).join('');
  const owners = options(['', ...r.heroes].map((id) => [id, actor(id)]));
  function fields(task, d) {
    return task
      ? `<label>Название задания<input name="title" required maxlength="240" placeholder="Например, вернуть лодку"></label>
    <label>Кто ведёт<select name="owner">${owners}</select></label>
    <label>Цели · по одной в строке<textarea name="goals" rows="3" maxlength="967" placeholder="Найти парус&#10;Отвести лодку в гавань"></textarea></label>
    <small>До 8 целей по 120 знаков. Если оставить поле пустым, задание можно будет выполнить одной отметкой.</small>`
      : `<div class="quest-pair">
    <label>Вид записи<select name="kind">${options(r.kinds.map((k) => [k, k]))}</select></label>
    <label>Задание<select name="task"><option value="0">Без привязки</option>${links(d)}</select></label></div>
    <label>Что произошло<textarea name="text" required rows="4" maxlength="1200" placeholder="Что узнали, о чём договорились, что делать дальше"></textarea></label><small data-q-length></small>`;
  }
  const links = (d) => options(d.tasks.map((t) => [t.id, t.title]));
  function validate(c) {
    if (c.op === 'task') {
      if (!c.title) return 'Введите название задания.';
      if (c.goals.length > 8) return 'Оставьте до восьми целей.';
      if (c.goals.some((s) => s.length > 120)) return 'Сократите каждую цель до 120 знаков.';
      if (new Set(c.goals.map(r.normalize)).size !== c.goals.length)
        return 'Цели повторяются. Уточните каждую строку.';
    } else if (!c.text) return 'Введите текст записи.';
    else if (c.text.length > 1200) return 'Сократите запись до 1200 знаков.';
    return r.command(c) ? '' : r.errors.questInput;
  }
  function mount(host, io, seed, data, send, back) {
    let draft = { ...empty(seed.op), ...seed };
    const task = draft.op === 'task';
    const find = (s) => host.querySelector(s);
    host.innerHTML = `<form class="quest-form">
      <h3>${draft.id ? 'Изменить' : 'Добавить'} ${task ? 'задание' : 'запись'}</h3>
      <p class="quest-privacy">${io.local ? 'На этом устройстве · для героев этой партии.' : 'Это увидят мастер и все игроки, включая тех, кто войдёт позже.'}</p>
      ${fields(task, data)}
      <p data-q-check role="status"></p>
      <div data-q-conflict hidden><p></p><button type="button" data-q-sync class="paper-action">Применить мои правки к этой версии</button><button type="button" data-q-fork class="paper-action">Сохранить отдельной записью</button></div>
      <div class="quest-buttons"><button class="solid" data-q-save type="submit">${io.local ? 'Сохранить на листе' : draft.id ? 'Сохранить для всех' : 'Добавить для всех'}</button>
      <button type="button" class="paper-action" data-q-cancel>Отмена</button></div>
      <button type="button" class="paper-action" data-q-remove ${draft.id ? '' : 'hidden'}>${task ? 'Удалить задание' : 'Удалить запись'}</button>
    </form>`;
    const form = find('form'),
      e = form.elements;
    let choices = task ? '' : links(data);
    function setup() {
      for (const key of task ? ['title', 'owner', 'goals'] : ['kind', 'text', 'task'])
        e[key].value = draft[key];
    }
    setup();
    function request() {
      const { op, id, rev } = draft;
      return {
        type: 'quest',
        op,
        id,
        rev,
        ...(task
          ? {
              title: draft.title.trim(),
              owner: draft.owner,
              goals: draft.goals
                .split('\n')
                .map((v) => v.trim())
                .filter(Boolean),
            }
          : { kind: draft.kind, text: draft.text.trim().replaceAll('\t', ' '), task: draft.task }),
      };
    }
    let disabled = false;
    function refresh(next, blocked) {
      data = next;
      disabled = blocked;
      if (!task) {
        const list = links(data);
        if (choices !== list) {
          e.task.innerHTML = '<option value="0">Без привязки</option>' + list;
          choices = list;
        }
        e.task.value = draft.task;
        find('[data-q-length]').textContent = draft.text.length + ' / 1200';
      }
      const original = r.find(data, draft.id);
      const stale = !!draft.id && original?.rev !== draft.rev;
      const missing = !task && draft.task && !data.tasks.some((t) => t.id === draft.task);
      const c = request();
      const error = missing
        ? 'Задание удалено. Выберите другую привязку или «Без привязки».'
        : validate(c);
      const conflict = find('[data-q-conflict]');
      conflict.hidden = !stale;
      find('[data-q-sync]').hidden = !original || !r.canEdit(original, io.by);
      find('[data-q-sync]').disabled = blocked;
      if (stale)
        conflict.querySelector('p').textContent = original
          ? 'Запись изменена. Сейчас сохранено · ' +
            (original.steps
              ? [
                  original.title,
                  actor(original.owner),
                  ...original.steps.map((s) => (s.done ? '✓ ' : '○ ') + (s.text || original.title)),
                ].join(' · ')
              : [original.kind, r.find(data, original.task)?.title, original.text]
                  .filter(Boolean)
                  .join(' · '))
          : 'Запись удалена. Ваш текст остался здесь.';
      const resets =
        task &&
        original?.steps?.some(
          (s) =>
            s.done &&
            !(c.goals.length ? c.goals : ['']).some((v) => r.normalize(v) === r.normalize(s.text)),
        );
      find('[data-q-check]').textContent =
        error || (resets ? 'У изменённых и удалённых целей снимутся отметки.' : '');
      find('[data-q-save]').disabled = !!error || blocked || stale;
      find('[data-q-remove]').disabled = blocked || stale;
      for (const input of form.querySelectorAll(
        'input,textarea,select,[data-q-cancel],[data-q-fork]',
      ))
        input.disabled = io.busy;
    }
    const remember = () => io.drafts.set(io.by, { ...draft });
    form.onpaste = (event) => {
      const field = event.target;
      if (!field.matches('textarea,input')) return;
      const pasted = event.clipboardData?.getData('text/plain').replace(/\r\n?/g, '\n') ?? '';
      if (
        field.value.length - field.selectionEnd + field.selectionStart + pasted.length >
        field.maxLength
      ) {
        event.preventDefault();
        find('[data-q-check]').textContent =
          'Текст не вставлен. В этом поле до ' + field.maxLength + ' знаков.';
      }
    };
    form.oninput = () => {
      if (task)
        Object.assign(draft, { title: e.title.value, owner: e.owner.value, goals: e.goals.value });
      else
        Object.assign(draft, {
          kind: e.kind.value,
          text: e.text.value,
          task: Number(e.task.value),
        });
      remember();
      refresh(data, disabled);
    };
    find('[data-q-cancel]').onclick = () => {
      if (
        io.drafts.has(io.by) &&
        !window.confirm('Сбросить черновик? Сохранённые записи останутся.')
      )
        return;
      io.drafts.delete(io.by);
      back();
    };
    find('[data-q-sync]').onclick = () => {
      const updated = r.find(data, draft.id);
      if (disabled || !updated || !r.canEdit(updated, io.by)) return;
      draft.rev = updated.rev;
      remember();
      refresh(data, disabled);
      find('[data-q-save]').focus();
    };
    find('[data-q-fork]').onclick = () => {
      draft = { ...draft, id: 0, rev: 0 };
      remember();
      find('h3').textContent = task ? 'Добавить задание' : 'Добавить запись';
      find('[data-q-remove]').hidden = true;
      if (!io.local) find('[data-q-save]').textContent = 'Добавить для всех';
      refresh(data, disabled);
    };
    find('[data-q-remove]').onclick = () => {
      if (
        !disabled &&
        window.confirm(
          task
            ? 'Удалить задание и его цели? Записи журнала останутся без привязки.'
            : 'Удалить эту запись журнала?',
        )
      )
        void send({ type: 'quest', op: 'remove', id: draft.id, rev: draft.rev });
    };
    form.onsubmit = (ev) => {
      ev.preventDefault();
      if (!find('[data-q-save]').disabled) void send(request());
    };
    return refresh;
  }
  window.QuestForm = { mount, drafts, actor, owners, edit, empty };
})();
