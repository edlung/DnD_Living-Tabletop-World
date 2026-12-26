// A private reading mode. All actions still use the same checks, journal and
// projector as the long-form guide. No summaries are sent to the table.
(() => {
  const { esc, icon } = window.AtTable;
  const book = window.TableReading;

  function actions(frame, compact) {
    const { page, moment, chapter } = frame;
    const check = page.check.options.length || page.manualDcs.length;
    return `<div class="guide-tools">
      ${check ? `<button data-dice class="solid">${icon('dice')} Проверка</button>` : ''}
      ${moment.fight ? `<button class="subtle" data-cast="battle" data-id="${moment.fight}">${icon('grid')} Поле</button>` : ''}
      <button class="subtle" data-note>${icon('quill')} Решение</button>
      ${book.hasRoutes(chapter, page) ? '<button class="subtle" data-show-routes>Куда дальше</button>' : ''}
      ${chapter.number >= 9 ? '<button class="subtle" data-reader-council aria-haspopup="dialog">Совет</button>' : ''}
      <button class="cal-strip" data-book-time aria-haspopup="dialog"></button>
      ${compact ? `<span class="quick-location">${icon('lock')} ${frame.number} · ${esc(frame.location)} · ${page.minutes} мин</span>` : ''}
    </div>`;
  }
  function notebook(b, useTool, area) {
    if (b.hasAttribute('data-book-time'))
      return useTool(b, () => window.QuestBook.calendar(), window.QuestBook.summary);
    const target = b.hasAttribute('data-d-scene') ? window.DecisionBook : window.ClueBook;
    return useTool(
      b,
      () => target.open(b.dataset.dScene ?? b.dataset.clueRef),
      () => target.refresh(area),
    );
  }

  function quick(frame) {
    const { chapter, page, moment } = frame;
    // The longest rules take a smaller type on a phone, so that nothing falls below the fold.
    const words = [page.check.line, page.failForward, ...page.choices].join(' ').length;
    return `<div class="quick-scene"${words > 500 ? ' data-long' : ''}>
      <section class="quick-prompt">
        <img src="art/${esc(page.illustration)}.webp" alt="">
        <div><h3>Ход мастера</h3><p>${esc(moment.prompt)}</p></div>
      </section>
      <section data-quick-choices><h3>Что могут сделать герои</h3>
        <ul>${page.choices.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      </section>
      <section data-quick-check><h3>Проверка</h3><p>${esc(page.check.line)}</p></section>
      <section data-quick-help><h3>Как продолжить</h3><p>${esc(page.failForward)}</p></section>
    </div>
    <button class="paper-action" data-scene-clues>Улики и тайны · Материалы главы</button>
    ${book.onward(chapter, page)}
    ${book.decisionForm(page)}`;
  }
  window.Lantern.quickScene = { actions, quick, notebook };
})();
