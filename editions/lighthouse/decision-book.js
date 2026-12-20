// Only this module joins public entries with the private manuscript, choices
// and actual follow-up scenes. Reference codes are removed for both transports.
(() => {
  const { esc } = window.AtTable;
  const { pages, thumbs } = window.Lantern;
  const book = window.BookInventory,
    r = window.DecisionRules;
  const drafts = window.DecisionForm.drafts('bookDecisions');
  const key = (index) => 's' + (index + 1);
  const title = (f) => f.number + ' · ' + f.page.title;
  const note = (f) => window.TableReading.decision(f.page);
  const read = () => {
    const stock = book.state();
    return stock ? (stock.decisions ?? r.fresh()) : null;
  };
  const at = (data, ref) => data?.rows.find((v) => v.ref === ref);
  function button(index, data = read()) {
    const ref = key(index);
    return `<button type="button" class="paper-action" data-d-scene="${ref}">${at(data, ref) ? 'К решению команды' : 'Решение для команды…'}</button>`;
  }
  function refresh(area) {
    const data = read();
    for (const b of area.querySelectorAll('[data-d-scene]'))
      b.textContent = at(data, b.dataset.dScene) ? 'К решению команды' : 'Решение для команды…';
  }
  function options(data, selected, edit = false) {
    const paths = window.TableTrail.extension.snapshot()?.paths ?? {};
    const marked = new Set(data.rows.map((v) => v.ref));
    return pages
      .map((f) => {
        const ref = key(f.index);
        const known = marked.has(ref);
        const label = known
          ? 'У команды'
          : Object.hasOwn(paths, f.index)
            ? 'Есть исход'
            : note(f)
              ? 'Есть запись'
              : '';
        return `<option value="${ref}" ${selected === ref ? 'selected' : ''} ${edit && known && selected !== ref ? 'disabled' : ''}>${esc([title(f), label].filter(Boolean).join(' · '))}</option>`;
      })
      .join('');
  }
  function source(ref) {
    const f = ref && pages[Number(ref.slice(1)) - 1];
    if (!f) return null;
    const choice = window.TableTrail.extension.snapshot()?.paths?.[f.index];
    const outcome = f.chapter.consequences[choice];
    const current = window.TableWorld.entries().find(
      (v) => v.f.chapter.key === f.chapter.key && v.choice === choice,
    );
    const played = current && window.TableWorld.current().played[current.id];
    const where = current?.hook.at.map((n) => thumbs[n - 1].number).join(', ');
    const guidance = [];
    if (current?.conflict) guidance.push('Есть несовместимые исходы. Сверьте «Связи сюжета».');
    else if (played) {
      guidance.push(
        'Сыграно · ' + title(pages[played.at]) + ' · ' + window.TableWorld.who(played.actor),
      );
    } else if (current) guidance.push('Может вернуться · ' + where + ' · ' + current.hook.title);
    else guidance.push('Выберите сыгранный исход в «Связях сюжета» или за ширмой.');
    return {
      title: title(f),
      guidance: guidance.join(' '),
      decision: [
        ['Из журнала мастера', note(f)],
        ['Выбранный исход', outcome?.if],
      ],
      effect: [['По книге · сверьте с игрой', !current?.conflict && outcome?.then]],
      impact:
        played && !current.conflict
          ? [
              ['Слова за столом', played.note],
              ['Результат из книги', current.hook.result],
            ]
          : [],
    };
  }
  function mount(area, frame, ref) {
    window.DecisionView.mount(
      area,
      {
        by: 'dm',
        manage: true,
        drafts,
        read,
        source,
        options,
        scene: key(frame.index),
        ready: () => true,
        unavailable: 'Не удалось прочитать историю. Проверьте копию партии.',
        explain:
          'Команда видит сохранённые решения и последствия. Заметки и будущие события остаются в книге.',
        async send(c) {
          const error = await book.commit(r.heroes[0], c);
          if (!error) window.TableLAN?.refresh();
          return error;
        },
      },
      ref,
    );
  }
  function links() {
    const d = read();
    return { button: (i) => button(i, d), has: (i) => !!at(d, key(i)) };
  }
  window.DecisionBook = { mount, button, refresh, drafts, links };
})();
