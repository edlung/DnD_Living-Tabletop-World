// Private index. The only way from the book into the common record is an
// editable draft. Previewing an item or checking an answer sends nothing.
(() => {
  const { esc } = window.AtTable,
    r = window.ClueRules,
    book = window.BookInventory;
  const { clues, chapters, people } = window.DMBook;
  const drafts = window.ClueForm.drafts('bookClues');
  const source = new Map();
  const code = (q) => 'c' + (clues.indexOf(q) + 1);
  const secret = (p) => 'p' + (people.indexOf(p) + 1);
  for (const f of window.Lantern.thumbs) {
    const c = f.chapter,
      n = c.number,
      place = f.location;
    for (const q of clues.filter((q) => c.clues.includes(q.key))) {
      source.set(code(q), {
        chapter: n,
        kind: 'clue',
        title: q.name,
        place,
        text: q.appearance,
        privateText: q.statement,
      });
    }
    if (!c.puzzle) continue;
    const puzzle = 'q' + n;
    source.set(puzzle, {
      chapter: n,
      kind: 'mystery',
      place,
      title: 'Загадка · ' + place,
      text: c.puzzle.prompt,
      privateText: c.puzzle.solution,
    });
    c.puzzle.hints.forEach((text, i) =>
      source.set('h' + n + '-' + (i + 1), {
        chapter: n,
        kind: 'hint',
        title: 'Подсказка ' + (i + 1) + ' · ' + place,
        text,
        place,
        puzzle,
      }),
    );
  }
  for (const p of people) {
    if (p.secret)
      source.set(secret(p), {
        kind: 'mystery',
        title: 'Что скрывает ' + p.name + '?',
        text: '',
        place: '',
        privateText: p.secret,
      });
  }
  function read() {
    const d = book.state();
    return d ? (d.clues ?? r.fresh()) : null;
  }
  const known = (d, ref) => d?.rows.find((v) => v.ref === ref);
  function seed(ref, d) {
    const v = source.get(ref);
    if (!v) return null;
    const links = d.rows
      .filter((row) => row.ref && (v.puzzle === row.ref || source.get(row.ref)?.puzzle === ref))
      .map((row) => row.id);
    return { kind: v.kind, title: v.title, text: v.text, place: v.place, ref, links };
  }
  function label(ref, d) {
    const saved = known(d, ref);
    if (saved)
      return saved.kind === 'mystery'
        ? saved.answer
          ? 'Раскрыта · Открыть'
          : 'Вопрос открыт · К тайне'
        : 'У команды · Открыть';
    const kind = source.get(ref)?.kind;
    return kind === 'clue'
      ? 'Подготовить улику…'
      : kind === 'hint'
        ? 'Дать подсказку…'
        : 'Открыть вопрос…';
  }
  function button(ref) {
    if (!source.has(ref)) return '';
    return `<button type="button" class="paper-action" data-clue-ref="${ref}">${label(ref, read())}</button>`;
  }
  function refresh(area = document) {
    const buttons = area.querySelectorAll('[data-clue-ref]');
    const quick = area.querySelector('[data-clue-quick]');
    if (!buttons.length && !quick) return;
    const data = read();
    for (const b of buttons) b.textContent = label(b.dataset.clueRef, data);
    if (quick) {
      quick.hidden = !drafts.size && !data?.rows.length;
      quick.textContent = drafts.size
        ? 'Черновик · Улики и тайны'
        : data
          ? window.ClueView.describe(data)
          : 'Улики и тайны';
    }
  }
  function library(n, d) {
    const rows = [...source].filter(([, v]) => v.chapter === n);
    return `<label>Материалы главы · только мастеру<select data-i-chapter>
      ${chapters.map((c) => `<option value="${c.number}" ${n === c.number ? 'selected' : ''}>${c.number} · ${esc(c.title)}</option>`).join('')}</select></label>
      <div class="i-library">${rows
        .map(
          ([ref, v]) => `<button class="paper-action" data-i-ref="${ref}">
      <span>${esc(v.kind === 'hint' ? v.title.split(' · ')[0] : v.kind === 'mystery' ? 'Загадка главы' : v.title)}</span>
      <small>${label(ref, d)}</small></button>`,
        )
        .join('')}</div>`;
  }
  function mount(area, frame, ref) {
    window.ClueView.mount(
      area,
      {
        by: 'dm',
        manage: true,
        drafts,
        read,
        seed,
        library,
        chapter: frame.chapter.number,
        place: frame.location,
        ready: () => true,
        privateText: (ref) => source.get(ref)?.privateText,
        unavailable: 'Не удалось прочитать записи. Проверьте копию книги.',
        explain: 'Игроки видят сохранённые записи. Материалы главы и черновики видны только вам.',
        async send(c) {
          const error = await book.commit(r.heroes[0], c);
          if (!error) window.TableLAN?.refresh();
          return error;
        },
      },
      ref,
    );
  }
  window.addEventListener('inventory-change', () => refresh());
  window.ClueBook = { drafts, code, secret, mount, refresh, button };
})();
