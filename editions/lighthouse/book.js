(() => {
  const L = window.Lantern;
  const { el, read, write, tell } = window.AtTable;
  const stage = el('stage'),
    view = el('view'),
    controls = el('controls'),
    hint = el('hint');
  const panel = el('panel'),
    tray = el('throw');
  const c = view.getContext('2d', { alpha: false });
  const images = {},
    pending = new Map();
  const painter = L.painter(c, images);
  const valid = (n) => Number.isInteger(n) && n >= 0 && n < L.pages.length;
  const last = read('last'),
    bookmark = read('bookmark');
  const s = {
    page: L.pages[valid(last) ? last : valid(bookmark) ? bookmark : 0],
    firstVisit: !valid(last) && !valid(bookmark),
    mark: valid(bookmark) ? bookmark : null,
    screen: 'scene',
    previous: null,
    time: 0,
    dir: 1,
    progress: 1,
    hot: null,
    emphasis: new Map(),
    reveal: null,
    mouse: { x: 0, y: 0 },
    selected: null,
    quiet: L.quiet(),
    sound: L.sound(),
  };
  const pointer = { x: 0, y: 0 };
  let start = 0,
    played = 0,
    duration = 1,
    frame = 0,
    stamp = 0,
    w,
    h,
    ready = false,
    previousKey;
  const active = () => !document.hidden && !panel.open && tray.hidden;
  const buttons = new Map([['player-open', el('player-open')]]);
  const warm = (key) => {
    if (!pending.has(key)) {
      const img = new Image();
      const promise = new Promise((resolve) => {
        img.onload = () => {
          images[key] = img;
          resolve();
        };
        img.onerror = () => {
          tell('Не удалось загрузить иллюстрацию. Проверьте распаковку архива.');
          resolve();
        };
        img.src = 'art/' + key + '.webp';
      });
      pending.set(key, promise);
    }
    return pending.get(key);
  };
  const preload = (page, screen) => Promise.all(L.imagesFor(page, screen).map(warm));
  let areas = [];
  const contrast = matchMedia('(forced-colors: active)');
  contrast.addEventListener('change', update);
  const symbols = {
    audio: 'volume',
    dice: 'dice',
    mark: 'bookmark',
    person: 'people',
    card: 'quill',
    prev: 'back',
    next: 'arrow',
    close: 'close',
    desk: 'shelf',
    contents: 'list',
    locations: 'list',
    resume: 'bookmark',
    'player-open': 'people',
    'cast-map': 'monitor',
    journey: 'map',
  };
  function accessibleFace({ id, name, w }) {
    if (id === 'motion') return L.motionIcon();
    if (symbols[id]) return window.AtTable.icon(symbols[id]);
    if (id.startsWith('scene-')) return String(Number(id.slice(6)) + 1);
    if (id.startsWith('chapter-')) return 'Глава ' + L.thumbs[Number(id.slice(8))].number;
    if (id.startsWith('place-'))
      return L.thumbs.find((t) => t.chapter.place === id.slice(6)).number;
    if (id === 'cast') return 'ТВ';
    if (id === 'story' && w < 128) return 'Читать';
    if (id === 'journal' && w < 64) return window.AtTable.icon('quill');
    return window.AtTable.esc(name);
  }
  const chapterList = document.createElement('div');
  chapterList.className = 'contrast-chapters';
  controls.append(chapterList);
  const firstActions = [
    'story',
    'guide',
    'mark',
    'prev',
    'scene-0',
    'scene-1',
    'scene-2',
    'next',
    'person',
    'card',
  ];
  function expose(hits) {
    areas = hits;
    const visible = new Set();
    const list = contrast.matches && s.screen === 'chapters';
    chapterList.hidden = !list;
    if (list) {
      const cards = hits.filter((h) => h.id.startsWith('chapter-'));
      const top = Math.min(...cards.map((c) => c.y));
      chapterList.style.top = top + 'px';
      chapterList.style.height = Math.max(...cards.map((c) => c.y + c.h)) - top + 'px';
    }
    for (const info of hits) {
      const { id, x, y, w: width, h: height, name, current, pressed, disabled } = info;
      visible.add(id);
      let button = buttons.get(id);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        buttons.set(id, button);
      }
      button.hidden = false;
      button.dataset.action = id;
      const row = list && id.startsWith('chapter-');
      if (row) {
        const chapter = Number(id.slice(8));
        delete button.dataset.face;
        button.textContent =
          name +
          (s.page.i === chapter ? ' · Сейчас' : '') +
          (L.pages[s.mark]?.i === chapter ? ' · Закладка' : '');
      } else if (contrast.matches) {
        const face = accessibleFace(info);
        if (button.dataset.face !== face) {
          button.innerHTML = face;
          button.dataset.face = face;
        }
        button.title = name;
      } else if (button.dataset.face !== undefined || button.textContent !== name) {
        delete button.dataset.face;
        button.removeAttribute('title');
        button.textContent = name;
      }
      button.disabled = !!disabled;
      button.setAttribute('aria-label', row ? button.textContent : name);
      if (current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
      if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
      Object.assign(button.style, {
        left: x + 'px',
        top: y + 'px',
        width: width + 'px',
        height: height + 'px',
      });
      const parent = row ? chapterList : controls;
      if (button.parentNode !== parent) parent.append(button);
      button.onpointerenter = (e) => {
        if (e.pointerType !== 'touch') hover(info);
      };
      button.onfocus = () => {
        if (button.matches(':focus-visible')) hover(info);
      };
      button.onblur = button.onpointerleave = () => {
        if (s.hot === id) hover();
      };
    }
    if (s.screen === 'scene' && controls.firstElementChild !== buttons.get('story')) {
      controls.prepend(...firstActions.map((id) => buttons.get(id)).filter(Boolean));
    }
    for (const [id, b] of buttons) if (!visible.has(id)) b.hidden = true;
    el('heading').textContent =
      s.screen === 'scene'
        ? s.page.page.title
        : s.screen === 'atlas'
          ? 'Атлас архипелага'
          : 'Главы';
    el('scene-line').textContent = s.screen === 'scene' ? s.page.moment.line : '';
  }
  function hover(info) {
    s.hot = info?.id ?? null;
    hint.hidden = !info?.tip;
    if (!hint.hidden) {
      hint.textContent = info.name;
      const strip = info.id.startsWith('scene-');
      hint.classList.toggle('strip-hint', strip);
      const half = hint.offsetWidth / 2;
      hint.style.left = L.clamp(info.x + info.w / 2, half + 10, w - half - 10) + 'px';
      let y = info.y - hint.offsetHeight - 8;
      if (strip) {
        const story = areas.find((a) => a.id === 'story');
        if (story && y < story.y + story.h + 4) y = story.y - hint.offsetHeight - 8;
      }
      hint.style.top = (y > 0 ? y : info.y + info.h + 8) + 'px';
    }
    request();
  }
  function render(t, sync = false) {
    if (!ready) return;
    s.progress = s.quiet ? 1 : L.clamp((t - start) / duration);
    const hits = L.draw(painter, s, w, h);
    if (s.progress >= 0.79) s.reveal = null;
    if (sync) expose(hits);
  }
  function loop(t) {
    frame = 0;
    if (!ready || !active()) return;
    const dt = L.clamp(t - stamp, 0, 55);
    let moving = false;
    if (!s.quiet) {
      if (s.hot && !s.emphasis.has(s.hot)) s.emphasis.set(s.hot, 0);
      for (const [id, value] of s.emphasis) {
        const target = Number(id === s.hot);
        const next = value + (target - value) * (1 - Math.exp(-dt / 48));
        if (Math.abs(next - target) < 0.02) {
          if (target) s.emphasis.set(id, 1);
          else s.emphasis.delete(id);
        } else {
          s.emphasis.set(id, next);
          moving = true;
        }
      }
    }
    if (moving || s.progress < 1 || dt > 30 || s.quiet || s.hot !== previousKey) {
      stamp = t;
      if (!s.quiet) played += dt;
      s.time = played / 1000;
      for (const axis of ['x', 'y']) {
        s.mouse[axis] = s.quiet
          ? 0
          : s.mouse[axis] + (pointer[axis] - s.mouse[axis]) * (1 - Math.exp(-dt / 140));
      }
      previousKey = s.hot;
      render(t);
    }
    if (moving || (!s.quiet && s.screen === 'scene') || s.progress < 1) request();
  }
  function request() {
    if (ready && !frame && active()) frame = requestAnimationFrame(loop);
  }
  function resize() {
    if (!ready || (w === stage.clientWidth && h === stage.clientHeight)) return;
    touch = null;
    s.reveal = null;
    w = stage.clientWidth;
    h = stage.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4800000 / (w * h)));
    view.width = Math.round(w * ratio);
    view.height = Math.round(h * ratio);
    c.setTransform(view.width / w, 0, 0, view.height / h, 0, 0);
    c.imageSmoothingQuality = 'high';
    hover();
    render(performance.now(), true);
    request();
  }
  function update() {
    s.quiet = L.quiet();
    s.sound = L.sound();
    const status = el('tv-status').textContent;
    s.tv = status === 'ТВ закрыт' ? '' : status;
    if (s.quiet) {
      s.emphasis.clear();
      s.reveal = null;
      s.mouse = { x: 0, y: 0 };
      start = -10000;
    }
    hover();
    render(performance.now(), true);
    request();
  }
  let transition = 0;
  function change(screen, page = s.page) {
    el('notice').textContent = '';
    s.reveal = null;
    if (screen === 'scene' && s.screen !== 'scene' && !s.quiet && page !== s.page) {
      const key = s.screen === 'atlas' ? 'place-' + page.chapter.place : 'chapter-' + page.i;
      const rect = areas.find((a) => a.id === key);
      if (rect) {
        const frame = document.createElement('canvas');
        frame.width = view.width;
        frame.height = view.height;
        const source = frame.getContext('2d');
        if (source) {
          source.drawImage(view, 0, 0);
          s.reveal = { frame, rect };
        }
      }
    }
    const origin = s.page;
    const same = s.screen === screen;
    if (screen === 'atlas') s.voyage = window.TableWorld.current();
    s.screen = screen;
    s.page = page;
    window.TableAmbience.follow(page.chapter.place);
    if (page !== origin) window.TableSceneChecks.forget();
    s.selected = null;
    s.previous = same && screen === 'scene' && page !== origin ? origin : null;
    s.dir = page.index < origin.index ? -1 : 1;
    const id = ++transition;
    start = performance.now();
    duration = screen === 'atlas' ? 900 : screen === 'scene' ? 690 : 540;
    const keyboard = document.activeElement?.matches('button:focus-visible');
    const source = document.activeElement;
    update();
    if (keyboard && (source.hidden || source.disabled)) {
      buttons.get(screen === 'scene' ? 'story' : 'close')?.focus({ preventScroll: true });
    }
    void preload(page, screen).then(() => {
      if (id === transition) {
        render(performance.now());
        request();
      }
    });
    if (page.chapter.place !== origin.chapter.place) L.signal('place', page.chapter.place);
    else if (same && page !== origin) L.chime(page.index);
  }
  function go(n) {
    if (!valid(n)) return;
    s.firstVisit = false;
    change('scene', L.pages[n]);
    write('last', n);
  }
  const book = L.reader(s, go, mark);
  window.bookBackup.page = () => s.page.index;
  window.bookBackup.fromFight = (id) => book.backup(() => window.bookBackup.fight(id));
  window.bookBackup.fight = (id, edit = false) => {
    if (!Object.hasOwn(window.Lighthouse.fights, id)) return;
    book.cast('battle', id);
    const start = panel.querySelector('[data-private-battle]');
    if (!start.hidden) start.click();
    if (edit) panel.querySelector('[data-edit-timer]')?.click();
  };
  window.TableResume.bind('master', book.backup, window.bookBackup.fight, window.bookBackup.paused);
  window.TableCouncil.openDraft = () => {
    if (s.page.chapter.number < 9) go(L.thumbs[8].index);
    window.TableDesk.open(s, book, go, 'council');
  };
  window.ChartBook.open = (chosen) => {
    const d = window.AtTable.panel('Карта мира', '<div data-world-map></div>');
    d.scrollTop = 0;
    window.ChartBook.mount(
      d.querySelector('[data-world-map]'),
      s.page,
      () => book.cast('map'),
      chosen,
    );
  };
  window.addEventListener('chart-change', () => {
    if (s.screen === 'atlas') {
      s.voyage = window.TableWorld.current();
      update();
    }
  });
  window.DecisionBook.open = (ref) => window.TableDesk.open(s, book, go, 'decisions', ref);
  window.ClueBook.open = (ref) => window.TableDesk.open(s, book, go, 'clues', ref);
  window.ContactBook.open = (key) => window.TableDesk.open(s, book, go, 'contacts', key);
  window.QuestBook.open = (seed) => window.TableDesk.open(s, book, go, 'quests', seed);
  window.TableTrail.openDraft = () => window.TableDesk.open(s, book, go, 'evening');
  function mark() {
    s.mark = s.mark === s.page.index ? null : s.page.index;
    if (write('bookmark', s.mark))
      tell(s.mark === null ? 'Закладка убрана' : 'Закладка сохранена в главах и журнале');
    update();
  }
  function action(id) {
    const actions = {
      start: () => book.backup(() => panel.close(), false, true),
      desk: () => window.TableDesk.open(s, book, go),
      story: () => book.open(),
      quick: () => book.open('quick'),
      guide: () => book.open('guide'),
      person: book.person,
      card: book.letter,
      scene: () => change('scene'),
      close: () => change('scene'),
      chapters: () => change(s.screen === 'chapters' ? 'scene' : 'chapters'),
      atlas: () => change(s.screen === 'atlas' ? 'scene' : 'atlas'),
      dice: () =>
        window.TableRolls.composer({ actor: 'dm', publish: window.TableProjector.publish }),
      cast: () => book.cast(),
      'cast-map': () => book.cast('map'),
      journey: () => window.ChartBook.open(s.selected),
      contents: book.contents,
      locations: book.locations,
      journal: book.journal,
      prev: () => go(s.page.index - 1),
      next: () => go(s.page.index + 1),
      mark,
      resume: () => go(s.mark),
      motion: L.motion,
      audio: L.audio,
    };
    if (Object.hasOwn(actions, id)) return actions[id]();
    if (id.startsWith('chapter-')) {
      const chapter = Number(id.slice(8));
      go(chapter === s.page.i ? s.page.index : L.thumbs[chapter].start);
      buttons.get('story')?.focus({ preventScroll: true });
    }
    if (id.startsWith('scene-')) go(s.page.start + Number(id.slice(6)));
    if (id.startsWith('place-')) {
      s.selected = id.slice(6);
      L.signal('place', s.selected);
      update();
    }
  }
  controls.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button && !button.disabled && button.dataset.action !== 'player-open')
      action(button.dataset.action);
  });
  document.addEventListener('keydown', (e) => {
    if (!active() || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || !ready) return;
    if (e.key === 'Escape' && s.screen !== 'scene') return change('scene');
    if (s.screen !== 'scene') return;
    const id = {
      ArrowLeft: 'prev',
      ArrowRight: 'next',
      t: 'cast',
      е: 'cast',
      n: 'start',
      т: 'start',
      m: 'desk',
      ь: 'desk',
      b: 'story',
      q: 'quick',
      й: 'quick',
      d: 'dice',
      и: 'story',
      в: 'dice',
    }[e.key];
    if (id) {
      e.preventDefault();
      action(id);
    }
  });
  let touch;
  stage.addEventListener('pointerdown', (e) => {
    if (s.screen === 'scene' && e.isPrimary && e.pointerType !== 'mouse' && e.target === view)
      touch = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  stage.addEventListener('pointerup', (e) => {
    if (touch?.id !== e.pointerId) return;
    const dx = e.clientX - touch.x,
      dy = e.clientY - touch.y;
    touch = null;
    if (s.screen === 'scene' && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
      go(s.page.index + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener('pointercancel', () => {
    touch = null;
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || s.quiet) return;
    pointer.x = 1 - (2 * e.offsetX) / w;
    pointer.y = 1 - (2 * e.offsetY) / h;
    if (e.target !== view) {
      const r = view.getBoundingClientRect();
      pointer.x = 1 - (2 * (e.clientX - r.left)) / w;
      pointer.y = 1 - (2 * (e.clientY - r.top)) / h;
    }
  });
  stage.addEventListener('pointerleave', () => {
    pointer.x = pointer.y = 0;
  });
  window.addEventListener('lantern-change', update);
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new window.ResizeObserver(resize).observe(stage);
  document.addEventListener('visibilitychange', request);
  new MutationObserver(update).observe(el('tv-status'), { childList: true });
  new MutationObserver(request).observe(tray, { attributes: true, attributeFilter: ['hidden'] });
  panel.addEventListener('close', request);
  const fonts = document.fonts;
  Promise.allSettled([
    preload(s.page, 'scene'),
    fonts?.load('700 44px Folio', 'Маяк 01'),
    fonts?.load('20px Reader', 'Праздник « »'),
  ])
    .then((results) => {
      if (results.some((r) => r.status === 'rejected')) tell('Используется системный шрифт.');
    })
    .finally(() => {
      ready = true;
      start = performance.now();
      duration = 720;
      resize();
      if (window.TableSlots.arrived()) window.TableDesk.welcome(() => book.open());
      void preload(s.page, 'chapters');
      void warm('archipelago');
    });
})();
