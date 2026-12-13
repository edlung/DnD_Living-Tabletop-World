(() => {
  const { el, esc, icon, panel, read } = window.AtTable;
  const L = window.Lantern,
    book = window.TableReading,
    project = window.TableProjector;
  const tabs = { story: 'Сцена', guide: 'За ширмой', materials: 'Материалы' };
  function chapterLinks({ chapter, start, index }) {
    const links = chapter.pages.map((scene, n) => {
      const current = index === start + n ? 'aria-current="page"' : '';
      return `<button data-chapter-scene="${start + n}" ${current}>
        <span>${String(n + 1).padStart(2, '0')}</span>${esc(scene.title)}
      </button>`;
    });
    return `<nav class="chapter-links" aria-label="Сцены главы">${links.join('')}</nav>`;
  }
  // Preserve the paragraph at the top of the reading area when lines rewrap.
  function trackReading(area) {
    let anchor;
    const start = () =>
      area.getBoundingClientRect().top +
      (area.querySelector('.guide-tools,.material-tools')?.offsetHeight ?? 0);
    function remember() {
      if (!area.isConnected || !area.clientWidth) return;
      anchor = null;
      if (!area.scrollTop || area.querySelector('textarea:focus')) return;
      const top = start();
      for (const node of area.querySelectorAll('p,li,summary,h3,label')) {
        const box = node.getBoundingClientRect();
        if (!box.height || box.bottom <= top) continue;
        anchor = { node, offset: (box.top - top) / box.height, width: area.clientWidth };
        break;
      }
    }
    area.addEventListener('scroll', () => {
      if (!anchor || area.clientWidth === anchor.width) remember();
    });
    // The observed node is owned by this page, including temporary tool returns.
    const observer = new ResizeObserver(() => {
      if (!area.isConnected || !area.clientWidth) return;
      if (
        anchor?.node.isConnected &&
        area.clientWidth !== anchor.width &&
        !area.querySelector('textarea:focus')
      ) {
        const box = anchor.node.getBoundingClientRect();
        if (box.height) area.scrollTop += box.top - start() - box.height * anchor.offset;
      }
      remember();
    });
    observer.observe(area);
    return remember;
  }
  function reader(state, go, mark) {
    const d = el('panel');
    d.addEventListener('keydown', (e) => {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.target.closest('textarea, input, select') ||
        !['ArrowLeft', 'ArrowRight'].includes(e.key)
      )
        return;
      const turn = d.querySelector(e.key === 'ArrowLeft' ? '[data-flip="-1"]' : '[data-flip="1"]');
      if (!turn) return;
      e.preventDefault();
      turn.click();
    });
    const cast = (type = 'place', id) => {
      const { chapter, page, moment } = state.page;
      project.controls(chapter, page, moment, type, id);
    };
    const { journal, backup, bindDecision, drafts } = L.createJournal(state, go);
    function open(section = 'story', positions = new Map()) {
      const { page, chapter, moment, n, location, number, index } = state.page;
      const ready = page.check.options.length || page.manualDcs.length;
      panel(
        page.title,
        `<section class="reading">
        <div class="endpaper">
          <img src="art/${page.illustration}.webp" alt="">
          <div><span class="fine pale">Глава ${number} · ${esc(location)}</span>
          <h3>${esc(chapter.title)}</h3>
          ${chapterLinks(state.page)}</div>
        </div>
        <section class="leaf">
          <nav class="paper-tabs" aria-label="Разделы книги">${Object.entries(tabs)
            .map(([key, title]) => `<button data-tab="${key}">${title}</button>`)
            .join('')}</nav>
          <section class="page-body" id="page-body" tabindex="0" aria-label="Текст для мастера"></section>
          <footer class="leaf-footer">
            <button class="page-arrow" data-flip="-1" aria-label="Предыдущая сцена" ${index === 0 ? 'disabled' : ''}>${icon('back')}</button>
            <button data-reader-mark>${icon('bookmark')}<span>Закладка</span></button>
            <button data-contents aria-label="Оглавление · Сцена ${n + 1} из ${chapter.pages.length}" title="Оглавление" aria-haspopup="dialog">
              ${icon('list')} Оглавление · ${n + 1}/${chapter.pages.length}
            </button>
            <button data-screen aria-label="Подготовить показ на ТВ" title="Подготовить показ на ТВ" aria-haspopup="dialog">
              ${icon('monitor')}<span>На ТВ</span>
            </button>
            <button class="page-arrow" data-flip="1" aria-label="Следующая сцена" ${index === L.pages.length - 1 ? 'disabled' : ''}>${icon('arrow')}</button>
          </footer>
        </section></section>`,
      );
      const area = el('page-body');
      area.addEventListener('shared-check', () => window.TableSceneChecks.hint(area, page));
      const track = trackReading(area);
      const bookmark = d.querySelector('[data-reader-mark]');
      function syncBookmark() {
        const marked = state.mark === index;
        bookmark.title = marked ? 'Убрать закладку' : 'Поставить закладку';
        bookmark.setAttribute('aria-label', bookmark.title);
        bookmark.setAttribute('aria-pressed', String(marked));
      }
      syncBookmark();
      bookmark.onclick = () => {
        mark();
        syncBookmark();
      };
      const guide = d.querySelector('[data-tab="guide"]');
      function syncDraft() {
        const pending = drafts.has(page.key);
        guide.dataset.draft = String(pending);
        if (pending) guide.setAttribute('aria-description', 'Есть несохранённый черновик');
        else guide.removeAttribute('aria-description');
      }
      // Store only the reader's position. Rebuild the text on each visit so
      // changes to decisions are also reflected in the final chapter.
      const positionKey = () => index + '/' + section;
      function remember() {
        positions.set(positionKey(), {
          top: area.scrollTop,
          expanded: [...area.querySelectorAll('details')].map((item) => item.open),
        });
      }
      function turnTo(target, focus) {
        if (target === index) return;
        remember();
        go(target);
        open('story', positions);
        const next = d.querySelector(focus);
        (next.disabled ? d.querySelector('[data-contents]') : next).focus({ preventScroll: true });
      }
      // Tools reuse the one modal. Keep the actual page, including expanded
      // details, draft text and scroll position, until the result is dismissed.
      function useTool(button, launch, onReturn) {
        const leaf = [...d.children];
        const top = area.scrollTop;
        launch();
        if (area.isConnected) return;
        function resume() {
          if (d.open || state.page.index !== index) return;
          d.replaceChildren(...leaf);
          d.showModal();
          d.scrollTop = 0;
          area.scrollTop = top;
          button.focus({ preventScroll: true });
          // The contents can also lead to saves and the journal. Reflect any
          // edits in this scene and in the final chapter on the way back.
          if (button.matches('[data-contents], [data-open-journal]') && section !== 'story') {
            remember();
            draw(section);
          }
          onReturn?.();
          window.TableSceneChecks.hint(area, page);
        }
        d.addEventListener(
          'close',
          () => {
            const tray = el('throw');
            if (tray.hidden) return resume();
            tray.addEventListener('throw-end', resume, { capture: true, once: true });
          },
          { capture: true, once: true },
        );
      }
      const draw = (key) => {
        const back = Object.keys(tabs).indexOf(key) < Object.keys(tabs).indexOf(section);
        section = key;
        d.querySelectorAll('[data-tab]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b.dataset.tab === key)),
        );
        const tools =
          key === 'guide'
            ? `<div class="guide-tools">
          ${ready ? `<button data-dice class="solid">${icon('dice')} Проверка</button>` : ''}
          ${moment.fight ? `<button class="subtle" data-cast="battle" data-id="${moment.fight}">${icon('grid')} Поле</button>` : ''}
          <button class="subtle" data-note>${icon('quill')} Решение</button></div>`
            : '';
        area.innerHTML = tools + book[key](chapter, page, moment, n, drafts.size);
        if (key === 'materials') materialLinks(area);
        syncDraft();
        if (key === 'guide') {
          const echoes = document.createElement('section');
          area.querySelector('.guide-tools').after(echoes);
          window.LivingScenes.mount(echoes, state.page);
          bindDecision(area, page, syncDraft);
          window.TableSceneChecks.render(area, page);
        }
        const saved = positions.get(positionKey());
        if (saved)
          area.querySelectorAll('details').forEach((item, i) => {
            item.open = !!saved.expanded[i];
          });
        area.scrollTop = saved?.top ?? 0;
        track();
        if (!L.quiet())
          area.animate?.(
            [
              { opacity: 0.35, transform: 'translateX(' + (back ? '-' : '') + '14px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 245, easing: 'ease-out' },
          );
      };
      d.querySelectorAll('[data-tab]').forEach((b) => {
        b.onclick = () => {
          if (section === b.dataset.tab) return;
          remember();
          draw(b.dataset.tab);
        };
      });
      d.querySelector('[data-screen]').onclick = (e) => useTool(e.currentTarget, () => cast());
      d.querySelector('[data-contents]').onclick = (e) => {
        let target = index;
        useTool(
          e.currentTarget,
          () =>
            contents((chosen) => {
              target = chosen;
            }),
          () => turnTo(target, '[data-contents]'),
        );
      };
      d.querySelectorAll('[data-chapter-scene]').forEach((b) => {
        b.onclick = () => {
          if (b.hasAttribute('aria-current')) {
            d.querySelector('[data-tab="story"]').click();
            area.focus({ preventScroll: true });
          } else turnTo(Number(b.dataset.chapterScene), '[data-chapter-scene][aria-current]');
        };
      });
      d.querySelectorAll('[data-flip]').forEach((b) => {
        const step = Number(b.dataset.flip);
        b.onclick = () => turnTo(index + step, '[data-flip="' + step + '"]');
      });
      area.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.hasAttribute('data-open-journal')) return useTool(b, journal);
        if (b.hasAttribute('data-island'))
          return turnTo(Number(b.dataset.island), '[data-contents]');
        if (b.hasAttribute('data-recall')) {
          d.querySelector('[data-tab="materials"]').click();
          revealGroup(area, area.querySelector('[data-records]').parentElement);
          return;
        }
        if (b.hasAttribute('data-dice')) {
          const checks = window.TableSceneChecks;
          const previous = checks.last(page);
          useTool(
            b,
            () => checks.open(page, project.publish),
            () => {
              if (previous !== checks.last(page)) checks.render(area, page, true);
            },
          );
        }
        if (b.dataset.cast) useTool(b, () => cast(b.dataset.cast, b.dataset.id));
        if (b.hasAttribute('data-note')) {
          area.querySelector('textarea').focus({ preventScroll: true });
          area.scrollTop = area.scrollHeight;
        }
        if (b.dataset.damage) {
          const actor = window.Lighthouse.fights[moment.fight]?.actors.find(
            (a) => a.id === b.dataset.damage,
          );
          if (actor?.damage) {
            const { sides, count, bonus } = actor.damage;
            useTool(b, () =>
              window.TableRolls.composer({
                actor: 'dm',
                publish: project.publish,
                sides,
                count,
                modifier: bonus,
              }),
            );
          }
        }
      };
      draw(section);
    }
    function revealGroup(area, item) {
      if (item.matches('details')) item.open = true;
      const title = item.firstElementChild;
      if (title.matches('h3')) title.tabIndex = -1;
      title.focus({ preventScroll: true });
      area.scrollTop +=
        item.getBoundingClientRect().top -
        area.querySelector('.material-tools').getBoundingClientRect().bottom -
        8;
    }
    function materialLinks(area) {
      book.filterNotes(area);
      const groups = [...area.querySelectorAll(':scope > .read-block, :scope > details')];
      const nav = document.createElement('nav');
      nav.className = 'material-tools';
      nav.setAttribute('aria-label', 'Группы материалов');
      nav.innerHTML = `<label>К разделу<select>
        <option value="">Все разделы</option>
        ${groups.map((item, i) => `<option value="${i}">${esc(item.firstElementChild.textContent)}</option>`).join('')}
        </select></label><button class="paper-action">Свернуть всё</button>`;
      area.prepend(nav);
      const select = nav.querySelector('select');
      select.onchange = () => {
        if (!select.value) return;
        const item = groups[Number(select.value)];
        revealGroup(area, item);
        select.value = '';
      };
      nav.querySelector('button').onclick = () => {
        area.querySelectorAll('details[open]').forEach((item) => (item.open = false));
        area.scrollTop = 0;
      };
    }
    function person() {
      const who = state.page.person;
      panel(
        who.name,
        `<section class="encounter"><img src="art/portrait-${esc(who.key)}.webp" alt="">
        <div><span class="fine">На сцене</span><p>${esc(who.public)}</p>
        <h3>Голос и реплики</h3><p>${esc(who.voice)}</p>
        <button class="solid" data-more>${icon('people')} Материалы главы</button>
        ${state.page.chapter.people.includes(who.key) ? `<button class="subtle" data-portrait>${icon('monitor')} Подготовить показ портрета</button>` : ''}
        </div></section>`,
      );
      d.querySelector('[data-more]').onclick = () => open('materials');
      const b = d.querySelector('[data-portrait]');
      if (b) b.onclick = () => cast('portrait', who.key);
    }
    function letter() {
      const { letter, card } = state.page;
      if (!card) return open('materials');
      panel(
        card.title,
        `<div class="handout"><span class="fine">Раздатка</span>
        <p>${esc(card.text)}</p>
        <blockquote>${esc(card.task)}</blockquote>
        <button class="solid" data-handout>${icon('monitor')} Подготовить показ</button></div>`,
      );
      d.querySelector('[data-handout]').onclick = () => cast('event', letter);
    }
    function locations() {
      const list = Object.entries(L.places).map(([id, place]) => {
        const chapters = L.thumbs.filter((t) => t.chapter.place === id);
        return `<section><h3>${esc(place.name)}${chapters.length > 1 ? ' · ' + chapters.length + ' главы' : ''}</h3>
          ${chapters.map((f) => `<button class="paper-action" data-location="${f.i}">${f.number} · ${esc(f.chapter.title)}</button>`).join('')}</section>`;
      });
      panel(
        'Места архипелага',
        `<div class="locations"><button class="solid" data-map>${icon('monitor')}Подготовить показ карты</button>${list.join('')}</div>`,
      );
      d.querySelector('[data-map]').onclick = () => cast('map');
      d.querySelectorAll('[data-location]').forEach(
        (button) =>
          (button.onclick = () => {
            const i = Number(button.dataset.location);
            d.close();
            go(i === state.page.i ? state.page.index : L.thumbs[i].start);
          }),
      );
    }
    function contents(choose = go) {
      const sections = L.thumbs.map(({ chapter, number, start }) => {
        const links = chapter.pages.map((page, i) => {
          const index = start + i;
          const current = state.page.index === index ? 'aria-current="page"' : '';
          const recorded = drafts.has(page.key)
            ? ' · Черновик'
            : book.decision(page)
              ? ' · Запись'
              : '';
          const mark =
            state.mark === index ? `<small aria-label="Закладка">${icon('bookmark')}</small>` : '';
          return `<li><button data-scene-link="${index}" ${current}><span>${esc(page.title)} <small>· ${page.minutes} мин${recorded}</small></span>${mark}</button></li>`;
        });
        return `<section><span class="fine">Глава ${number}</span><h3>${esc(chapter.title)}</h3><p class="duration">${esc(chapter.duration)}</p><ol>${links.join('')}</ol></section>`;
      });
      const last = read('last');
      const shortcut = (title, index) =>
        `<button class="paper-action" data-shortcut="${index}">${title} · ${L.pages[index].number} · ${esc(L.pages[index].page.title)}</button>`;
      const links =
        shortcut('Продолжить', Number.isInteger(last) && L.pages[last] ? last : state.page.index) +
        (state.mark !== null ? shortcut('К закладке', state.mark) : '') +
        shortcut('С начала главы', state.page.start);
      panel(
        'Оглавление',
        `<nav class="routes" aria-label="Место чтения">${links}<button class="paper-action" data-copies>${icon('shelf')}Сохранения</button></nav><div class="route-help"><strong>Маршрут команды · 3-й уровень</strong><p>${esc(window.DMBook.order)}</p></div><div class="toc">${sections.join('')}</div>`,
      );
      d.querySelector('[data-copies]').onclick = () => backup(() => contents(choose));
      d.querySelectorAll('[data-shortcut]').forEach(
        (button) =>
          (button.onclick = () => {
            d.close();
            choose(Number(button.dataset.shortcut));
          }),
      );
      d.querySelector('.toc').onclick = (e) => {
        const link = e.target.closest('[data-scene-link]');
        if (!link) return;
        d.close();
        choose(Number(link.dataset.sceneLink));
      };
      d.scrollTop = 0;
      d.querySelector('[data-shortcut]').focus({ preventScroll: true });
    }
    return { open, person, letter, contents, locations, journal, cast, backup, bindDecision };
  }
  L.reader = reader;
})();
