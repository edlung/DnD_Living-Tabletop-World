(() => {
  const { esc, el, panel, tell, icon } = window.AtTable;
  const { paths, move } = window.PathStories;
  const P = window.HeroPaths;
  const { ids, short, pair, names, sheet, label, status, summary, drafts } = P;
  const portrait = (id) => `<img alt="" src="art/portrait-${id}.webp">`;
  const button = (attr, name, style = 'subtle') =>
    `<button type="button" class="${style}" data-${attr}>${name}</button>`;
  const memory = (v, title) =>
    `<div class="path-memory"><small>${title}${sheet ? '' : ' · ' + esc(label(v.scene))}</small><p>${esc(v.text)}</p></div>`;
  function switcher(id, d) {
    if (sheet) return '';
    const choice = ids
      .map(
        (k) => `<button data-path-hero="${k}" aria-pressed="${id === k}">
      ${portrait(k)}<span><b>${short(k)}</b><small>${drafts.has(k) ? 'Черновик' : status(d.heroes[k])}</small></span></button>`,
      )
      .join('');
    return `<div class="path-switch">${choice}</div>`;
  }
  function header(id, d, scene) {
    const h = d.heroes[id];
    const hero = window.LighthouseHeroes[id];
    const steps = [
      ['Поступок', !!h],
      ['Путь', !!h?.chosen],
      ['Приём', !!h?.use],
      ['Наследие', !!h?.gift],
    ];
    return `${switcher(id, d)}
    <div class="path-heading">${sheet ? portrait(id) : ''}<div>
      <small>${sheet ? 'Моя история' : esc(label(scene))}</small>
      <h3>${esc(hero.name)}</h3><p>${esc(hero.motive)}</p></div>
      ${button('to-pairs', 'Уговоры ' + icon('people'), 'paper-action')}</div>
    <ol class="path-steps" aria-label="Личная история">${steps.map(([name, done], i) => `<li class="${done ? 'reached' : ''}" ${steps.findIndex((s) => !s[1]) === i ? 'aria-current="step"' : ''}><span>${done ? '✓' : i + 1}</span>${name}</li>`).join('')}</ol>`;
  }
  function direction(id, k, h) {
    const s = paths[id][k];
    const proof = h?.proofs[k];
    return `<article class="path-option">
      <small>${proof ? 'Можно выбрать' : 'Условие пути'}</small><h3>${s.title}</h3>
      ${proof ? memory(proof, 'Поступок') : `<p>${s.deed}</p>`}
      <details><summary>${s.skill}</summary><p>${s.effect}</p><small>Когда передашь опыт</small><p>${s.echo}</p></details>
      ${proof ? button('choose-path="' + k + '"', h.chosen ? 'Сменить путь' : 'Выбрать путь', 'solid') : button('earn="' + k + '"', 'Записать поступок')}
    </article>`;
  }
  function personal(id, h) {
    const chosen = h?.chosen;
    const cards = Object.keys(paths[id])
      .filter((k) => k !== chosen)
      .map((k) => direction(id, k, h))
      .join('');
    if (!chosen)
      return `<p>${h ? 'Выбери открытый путь или сыграй другой поступок.' : 'Запиши, что уже произошло за столом. Каждый поступок открывает один путь.'} Нажми на название приёма, чтобы узнать его действие.</p><div class="path-grid">${cards}</div>`;
    const s = paths[id][chosen];
    return `<article class="path-selected">
      <small>${s.title} · ${status(h)}</small><h3>${s.skill}</h3>
      <p>${s.effect}</p>
      ${h.use ? memory(h.use, 'Результат') : button('use-path', 'Отметить применение', 'solid')}
      ${h.gift ? memory(h.gift, 'Опыт передан') : ''}
      ${h.use ? `<p><b>${h.gift ? 'Теперь всегда' : 'После передачи опыта'}</b> · ${s.echo}</p>${h.gift ? '' : `<p>${s.gift}</p>${button('gift', 'Записать передачу опыта')}`}` : ''}
      ${memory(h.proofs[chosen], 'С чего всё началось')}
      </article>
      ${h.use ? '' : `<details data-alternative><summary>Другой путь</summary><p>До применения приёма можно сменить путь по другому поступку.</p>${cards}</details>`}`;
  }
  function pairAction(p, other) {
    if (!p) return button('pact="' + other + '"', 'Записать уговор');
    if (p.use) return memory(p.use, 'Общий ход использован');
    if (p.kept) return button('duet="' + other + '"', 'Отметить общий ход', 'solid');
    if (p.strain) return button('keep="' + other + '"', 'Как вы исправили ситуацию');
    return `<div class="ledger-tools">${button('keep="' + other + '"', 'Как сдержали слово')}${button('strain="' + other + '"', 'Не получилось', 'paper-action')}</div>`;
  }
  function companion(id, other, d) {
    const k = pair(id, other);
    const p = d.pairs[k];
    const s = move(k, p);
    const ready = p?.kept;
    return `<article class="path-option" data-with="${other}" tabindex="-1">
      <div class="path-together">${portrait(other)}<div><small>${names(k)}</small><h3>${s.title}</h3></div></div>
      ${p ? memory(p.pact, 'Уговор') : `<p>${s.ask}</p>`}
      ${p?.strain ? memory(p.strain, 'Что помешало') : ''}
      ${ready ? memory(p.kept, p.strain ? 'Как исправили' : 'Слово сдержано') : p ? `<p>${s.trial}</p>` : ''}
      ${ready ? `<p>${s.effect}</p>` : `<details><summary>Что даёт общий ход</summary><p>${s.effect}</p></details>`}
      ${pairAction(p, other)}
    </article>`;
  }
  function overview(id, d, scene) {
    const h = d.heroes[id];
    return `${header(id, d, scene)}
      <section tabindex="-1" data-personal>
        <small>Личный приём · Один раз за приключение, с согласия мастера</small>
        ${personal(id, h)}
        ${sheet ? '' : window.HeroScenes.hook(id, h)}
      </section>
      <section tabindex="-1" data-together>
        <h3>Договорённости</h3>
        <p>Обсудите уговор вдвоём. Сдержите слово в другом эпизоде или вместе исправьте то, что сорвалось. Вы получите один общий ход на пару за всё приключение.</p>
        <div class="path-grid">${ids
          .filter((k) => k !== id)
          .map((k) => companion(id, k, d))
          .join('')}</div>
      </section>
      <p class="path-rules">${sheet ? 'Записи хранятся на этом устройстве. На одном устройстве уговор виден обоим героям. На разных договоритесь, кто его ведёт.' : 'Записывайте только то, что игроки согласились рассказать. Листы ведутся отдельно.'} Передача опыта здесь — часть истории. Для очков опыта и повышения откройте «Опыт и уровни» в книге или нажмите на уровень в листе. Для отмены откройте «Сохранения» и проверьте историю изменений.</p>`;
  }

  function question(id, { kind, arg, base }) {
    const s = paths[id][kind === 'earn' ? arg : base?.chosen];
    const p = move(pair(id, arg), base);
    switch (kind) {
      case 'earn':
        return [s.title, s.deed, 'Какой поступок вы сыграли?', 'Открыть путь'];
      case 'use':
        return [s.skill, s.effect, 'Что изменилось после приёма?', 'Приём использован'];
      case 'gift':
        return ['Передача опыта', s.gift, 'Кому и что удалось передать?', 'Передать опыт'];
      case 'pact':
        return [
          names(pair(id, arg)),
          p.ask,
          'Что вы пообещали друг другу?',
          'Оба согласны · Записать',
        ];
      case 'strain':
        return [
          names(pair(id, arg)),
          'Оставьте уговор открытым, если просто не успели. Если он сорвался, запишите причину. Другой общий ход откроется, когда вы вместе исправите ситуацию.',
          'Что помешало сдержать слово?',
          'Записать срыв уговора',
        ];
      case 'keep':
        return [
          names(pair(id, arg)),
          p.trial,
          base.strain ? 'Как вы вместе исправили ситуацию?' : 'Как вы выполнили уговор?',
          'Открыть общий ход',
        ];
      case 'duet':
        return [p.title, p.effect, 'Что получилось вместе?', 'Общий ход использован'];
    }
  }
  function editor(host, id, work, back) {
    const { kind, scene } = work;
    const use = kind === 'use' || kind === 'duet';
    const [title, cue, ask, action] = question(id, work);
    const recall = sheet ? [] : window.HeroScenes.recall(id, scene);
    host.innerHTML = `${switcher(id, P.current())}<section class="path-editor">
      <small>${short(id)} · ${sheet ? 'На моём листе' : esc(label(scene))}</small>
      <h3>${title}</h3><p>${cue}</p>
      ${work.base?.pact ? memory(work.base.pact, 'Наш уговор') : ''}${work.base?.strain ? memory(work.base.strain, 'Что помешало') : ''}
      ${recall.length ? `<details><summary>Из записей этой сцены</summary>${recall.map((t, i) => `<p>${esc(t)}</p>${t.length <= 240 ? button('borrow="' + i + '"', 'Вставить текст', 'paper-action') : ''}`).join('')}</details>` : ''}
      <form><label>${ask}<textarea rows="3" maxlength="240" data-path-note required></textarea></label>
      <p class="path-rules">${use ? 'Сначала согласуйте ход с мастером и сыграйте его. Подтверждение потратит единственное применение.' : 'Запиши уже сыгранный эпизод. Черновик останется в этой вкладке.'}</p>
      <div class="ledger-tools"><button class="solid" data-path-save>${action}</button>
      ${button('path-cancel', 'Назад', 'paper-action')}</div></form></section>`;
    const note = host.querySelector('[data-path-note]');
    const cancel = host.querySelector('[data-path-cancel]');
    note.value = work.text;
    const sync = () => {
      work = { ...work, text: note.value };
      if (work.text) drafts.set(id, work);
      else drafts.delete(id);
      cancel.textContent = work.text ? 'Сбросить черновик' : 'Назад';
      host.querySelector('[data-path-save]').disabled = !work.text.trim();
      for (const b of host.querySelectorAll('[data-borrow]')) b.disabled = !!work.text;
      refresh();
    };
    sync();
    note.oninput = sync;
    host.querySelectorAll('[data-borrow]').forEach(
      (b) =>
        (b.onclick = () => {
          note.value = recall[b.dataset.borrow];
          sync();
          note.focus();
        }),
    );
    host.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      if (note.value.trim()) P.save(id, work, () => back('Записано'));
    };
    cancel.onclick = () => {
      if (work.text && !window.confirm('Сбросить этот черновик?')) return;
      drafts.delete(id);
      back();
    };
    el('panel').scrollTop = 0;
    note.focus({ preventScroll: true });
    note.closest('form').scrollIntoView({ block: 'nearest' });
  }
  function refresh() {
    const b = el('hero-card')?.querySelector('[data-my-path]');
    if (!b) return;
    const id = b.dataset.myPath;
    const hint = summary(id);
    b.querySelector('span').textContent =
      'Мой путь' +
      (drafts.has(id) ? ' · Черновик' : hint === 'Два пути' ? ' и уговоры' : ' · ' + hint);
  }
  function mount(host, scene = null, selected = ids[0], partner, progress) {
    host.classList.add('ledger', 'hero-paths');
    function show(id, focus) {
      if (!host.isConnected) return;
      refresh();
      const d = P.current();
      const find = (s) => host.querySelector(s);
      function bindTabs() {
        host
          .querySelectorAll('[data-path-hero]')
          .forEach(
            (b) =>
              (b.onclick = () =>
                show(b.dataset.pathHero, '[data-path-hero=' + b.dataset.pathHero + ']')),
          );
      }
      function begin(work) {
        let form;
        editor(host, id, work, (message) => {
          refresh();
          if (!host.isConnected || !form.isConnected) return;
          show(id, ids.includes(work.arg) ? '[data-with=' + work.arg + ']' : '[data-personal]');
          if (message) tell(message);
        });
        form = find('form');
        bindTabs();
      }
      if (drafts.has(id)) return begin(drafts.get(id));
      host.innerHTML = overview(id, d, scene);
      if (sheet || progress) {
        const jump = document.createElement('button');
        jump.className = 'paper-action';
        jump.dataset.pathGrowth = id;
        jump.textContent = 'Опыт и уровень · ' + short(id);
        jump.onclick = () => (sheet ? window.SheetGrowth.open(id) : progress(id));
        find('[data-personal]').before(jump);
      }
      bindTabs();
      function jump(s) {
        const node = find(s);
        node.focus({ preventScroll: true });
        node.scrollIntoView({ block: 'nearest' });
      }
      find('[data-to-pairs]').onclick = () => jump('[data-together]');
      host.querySelectorAll('[data-choose-path]').forEach(
        (b) =>
          (b.onclick = () => {
            P.save(id, P.start(d, id, 'choose', b.dataset.choosePath, scene), () => {
              show(id, '[data-personal]');
              tell('Путь выбран');
            });
          }),
      );
      for (const [name, kind] of [
        ['earn', 'earn'],
        ['use-path', 'use'],
        ['gift', 'gift'],
        ['pact', 'pact'],
        ['keep', 'keep'],
        ['strain', 'strain'],
        ['duet', 'duet'],
      ]) {
        host.querySelectorAll('[data-' + name + ']').forEach(
          (b) =>
            (b.onclick = () => {
              begin(P.start(d, id, kind, b.getAttribute('data-' + name), scene));
            }),
        );
      }
      el('panel').scrollTop = 0;
      if (focus) jump(focus);
    }
    show(selected, partner ? '[data-with=' + partner + ']' : undefined);
  }
  function open(id) {
    const d = panel(sheet ? 'Мой путь' : 'Герои', '<div data-paths></div>');
    mount(d.querySelector('[data-paths]'), drafts.get(id)?.scene ?? null, id);
  }
  window.PathView = { mount, open, refresh };
})();
