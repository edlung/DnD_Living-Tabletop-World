(() => {
  const { esc, icon, read } = window.AtTable;
  const book = window.DMBook;
  function decision(page) {
    const value = read('decision-' + page.key);
    return typeof value === 'string' ? value : '';
  }
  const para = (s) => `<p>${esc(s)}</p>`;
  const list = (items) => `<ul>${items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
  const block = (title, body) =>
    `<section class="read-block"><h3>${esc(title)}</h3>${body}</section>`;
  const fold = (title, body) =>
    `<details class="paper-fold"><summary>${esc(title)}${icon('down')}</summary><div>${body}</div></details>`;
  const cast = (kind, id, label) =>
    `<button class="paper-action" data-cast="${kind}" data-id="${esc(id)}">${icon('monitor')}${esc(label)}</button>`;
  function paragraphs(text) {
    // The printed source sometimes stores a whole scene in one paragraph.
    // Break only at the end of a sentence, keeping Russian quotations intact.
    const sentences = text.match(/[^.!?…]+(?:[.!?…]+[»”)]?|$)/gu) ?? [text];
    const groups = [];
    let group = '',
      quoted = 0;
    for (const sentence of sentences) {
      group += sentence;
      quoted += (sentence.match(/«/g) ?? []).length - (sentence.match(/»/g) ?? []).length;
      if (group.length >= 260 && quoted <= 0) {
        groups.push(group.trim());
        group = '';
      }
    }
    if (group.trim()) groups.push(group.trim());
    return groups.map(para).join('');
  }
  function story(c, page, cue, scene) {
    return `<div class="voice-heading">${icon('quill')}<span class="fine">Прочитайте вслух</span></div>
      <div class="read-aloud">${paragraphs(scene === 0 ? c.readAloud : cue.line)}</div>
      ${scene === 0 ? block('Вступление к сцене', para(cue.line)) : ''}
      <div class="private-rule">${icon('lock')}Конец чтения · Только мастеру</div>
      <div class="margin-note"><span class="fine">Ход мастера</span>${para(cue.prompt)}</div>`;
  }
  function hasRoutes(chapter, page) {
    return chapter.number >= 2 && chapter.number <= 8 && chapter.pages.at(-1) === page;
  }
  function onward(chapter, page) {
    if (!hasRoutes(chapter, page)) return '';
    const choices = window.Lantern.thumbs.filter(
      (f) => f.chapter !== chapter && f.chapter.number >= 3 && f.chapter.number <= 9,
    );
    return fold(
      'Куда дальше',
      para(
        'Порядок островов выбирает команда. Число записей помогает вспомнить маршрут. На совет можно отправиться в любой момент.',
      ) +
        `<nav class="islands" aria-label="Следующая остановка">${choices
          .map((f) => {
            const saved = f.chapter.pages.filter((p) => decision(p).trim()).length;
            return `<button type="button" data-island="${f.index}">
        <strong>${f.number} · ${esc(f.location)}${f.chapter.number === 9 ? ' · Совет' : ''}</strong>
        <small>${saved ? 'Записей · ' + saved : 'Нет записей'}</small></button>`;
          })
          .join('')}</nav>`,
    );
  }
  function decisionForm(page) {
    return `<form data-decision><label>Решение и последствия · только мастеру<textarea name="decision" rows="3" maxlength="4000">${esc(decision(page))}</textarea></label><button class="paper-action" type="submit">Сохранить запись</button><span class="save-status" role="status"></span></form>${window.DecisionBook.button(window.Lantern.pages.find((f) => f.page === page).index)}`;
  }
  function guide(c, page, cue) {
    return (
      `<div class="voice-heading">${icon('lock')}<span class="fine">Только мастеру</span></div>` +
      block('Как вести сцену', paragraphs(page.text)) +
      block('Что могут сделать герои', list(page.choices)) +
      block(
        'Проверка',
        para(page.check.line) +
          (page.check.options.length || page.manualDcs.length
            ? `<button class="paper-action" data-dice>${icon('dice')}Подготовить проверку</button>`
            : ''),
      ) +
      block('Как продолжить', para(page.failForward)) +
      fold('Замысел главы', para(c.goal) + para(c.dmNote)) +
      (cue.fight
        ? fold(
            'Возможная схватка',
            para(window.Lighthouse.fights[cue.fight].trigger) +
              window.Lighthouse.fights[cue.fight].actors
                .filter((a) => a.damage)
                .map((a) =>
                  block(
                    a.name,
                    para(a.action) +
                      `<button class="paper-action" data-damage="${esc(a.id)}">${icon('dice')}Урон · ${esc(a.name)}</button>`,
                  ),
                )
                .join('') +
              cast('battle', cue.fight, 'Подготовить показ поля боя'),
          )
        : '') +
      (book.routes.defeat.chapter === c.number && book.routes.defeat.encounter === cue.fight
        ? fold(
            'Если встреча проиграна',
            para(book.routes.defeat.cost) +
              para(book.routes.defeat.ending) +
              para(book.routes.defeat.followup.choice),
          )
        : '') +
      onward(c, page) +
      (c.number >= 9
        ? `<button class="paper-action" data-recall>${icon('quill')} Сверить решения группы</button>`
        : '') +
      decisionForm(page)
    );
  }
  function person(id) {
    const p = book.people.find((p) => p.key === id);
    if (!p) return '';
    return `<details class="person"><summary><img src="art/portrait-${esc(id)}.webp" alt=""><span>${esc(p.name)}</span>${icon('down')}</summary><div>
      ${para(p.look)}${block('Голос и реплики', para(p.voice))}${block('Чего хочет', para(p.want))}${block('Что знает', list(p.knows) + para(p.boundary))}${block('Когда раскрыть тайну', para(p.secret) + para(p.reveal) + window.ClueBook.button(window.ClueBook.secret(p)))}${para(p.offer)}${para(p.change)}
      ${cast('portrait', id, 'Подготовить показ портрета')}</div></details>`;
  }
  function materials(c, page, cue, n, pending = 0) {
    const clues = book.clues.filter((q) => c.clues.includes(q.key));
    const cards = book.handouts.filter((p) => c.handouts.includes(p.key));
    const puzzle = c.puzzle;
    return (
      block('Действующие лица', c.people.map(person).join('')) +
      (cards.length
        ? block(
            'Раздатки',
            cards
              .map((h) =>
                fold(
                  h.title,
                  cast('event', h.key.replace('handout-', ''), 'Подготовить показ') +
                    para(h.text) +
                    para(h.task),
                ),
              )
              .join(''),
          )
        : '') +
      (clues.length
        ? block(
            'Улики',
            clues
              .map((q) =>
                fold(
                  q.name,
                  para(q.appearance) +
                    window.ClueBook.button(window.ClueBook.code(q)) +
                    fold('Вывод · только мастеру', para(q.statement)),
                ),
              )
              .join(''),
          )
        : '') +
      (puzzle
        ? fold(
            'Загадка и подсказки',
            para(puzzle.prompt) +
              window.ClueBook.button('q' + c.number) +
              puzzle.hints
                .map((hint, i) =>
                  fold(
                    'Подсказка ' + (i + 1),
                    para(hint) + window.ClueBook.button('h' + c.number + '-' + (i + 1)),
                  ),
                )
                .join('') +
              fold('Показать решение', para(puzzle.solution)),
          )
        : '') +
      fold(
        'Пути через главу',
        list(c.spotlight) +
          c.consequences.map((p) => block(p.if, para(p.then))).join('') +
          (c.detour ? block(c.detour.choice, para(c.detour.result)) : '') +
          c.guide.map((p) => block(p.title, para(p.text))).join(''),
      ) +
      fold(
        'Финал главы',
        paragraphs(c.ending) +
          block('Награды', list(c.reward) + '<loot-link source="Награда за главу"></loot-link>') +
          para(c.rest),
      ) +
      (c.number === book.routes.discovery.chapter
        ? fold(
            'Если герои разгадали тайну раньше',
            para(book.routes.discovery.choice) +
              para(book.routes.discovery.inference) +
              para(book.routes.discovery.followup.choice),
          )
        : '') +
      (c.number === 9 ? councilClues() : '') +
      (c.number >= 9 ? decisionsForEnding(pending) : '') +
      (c.number === book.chapters.length ? campaignEndings() : '') +
      cast('map', '', 'Подготовить показ карты')
    );
  }
  function councilClues() {
    return fold(
      'Улики к совету',
      para('Только для мастера. Выберите наблюдения, которыми герои действительно поделились.') +
        window.Lantern.thumbs
          .filter((f) => f.chapter.number < 9)
          .map((f) =>
            fold(
              f.number + ' · ' + f.location,
              book.clues
                .filter((q) => f.chapter.clues.includes(q.key))
                .map((q) =>
                  block(
                    q.name,
                    para(q.statement) + window.ClueBook.button(window.ClueBook.code(q)),
                  ),
                )
                .join(''),
            ),
          )
          .join(''),
    );
  }
  function decisionsForEnding(pending) {
    const entries = window.Lantern.pages.flatMap(({ page, number, location }) => {
      const note = decision(page);
      return note
        ? [
            `<article data-recap><span class="fine">${number} · ${esc(location)}</span><h4>${esc(page.title)}</h4>${para(note)}</article>`,
          ]
        : [];
    });
    const warn = pending
      ? `<button class="paper-action" data-open-journal>Несохранённых правок · ${pending} · Открыть журнал</button>`
      : '';
    return block(
      'Сохранённые решения',
      '<div data-records>' +
        warn +
        (entries.length
          ? `<div class="recap-search"><label>Найти в записях<input type="search" placeholder="Герой, место или решение" data-find-note></label>
      <output aria-live="polite">Записей · ${entries.length}</output></div>${entries.join('')}`
          : para('В журнале пока нет сохранённых решений.')) +
        '</div>',
    );
  }
  function filterNotes(area) {
    const input = area.querySelector('[data-find-note]');
    if (!input) return;
    const cards = [...area.querySelectorAll('[data-recap]')];
    const normalize = (s) => s.toLowerCase().replaceAll('ё', 'е').trim();
    input.oninput = () => {
      const query = normalize(input.value);
      let count = 0;
      for (const card of cards) {
        card.hidden = !normalize(card.textContent).includes(query);
        if (!card.hidden) count++;
      }
      area.querySelector('.recap-search output').textContent = count
        ? 'Записей · ' + count
        : 'Совпадений нет';
    };
  }
  function campaignEndings() {
    const paths = book.routes;
    return fold(
      'Варианты финала кампании',
      para(
        'Сверьте с решением группы в главе XI. Используйте только последствия выбранного пути.',
      ) +
        book.chapters
          .at(-2)
          .consequences.map((p) => fold(p.if, para(p.then)))
          .join('') +
        fold('Пример дежурства', para(paths.decision)) +
        ['refusal', 'discovery', 'defeat']
          .map((key) => {
            const p = paths[key];
            return fold(
              p.choice ?? p.cost,
              para(p.ending) + (p.followup ? para(p.followup.choice) : ''),
            );
          })
          .join(''),
    );
  }
  window.TableReading = {
    story,
    guide,
    materials,
    decision,
    filterNotes,
    decisionForm,
    hasRoutes,
    onward,
  };
})();
