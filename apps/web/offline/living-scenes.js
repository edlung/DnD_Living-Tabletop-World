// DM-only prompts come from the choices actually made, regardless of island order.
(() => {
  const { esc, exclusive, write, tell } = window.AtTable;
  const world = window.TableWorld;
  const { people } = window.Lighthouse;
  const { pages } = window.Lantern;
  const heroes = window.LighthouseHeroes;
  const options = (items, selected) =>
    Object.entries(items)
      .map(
        ([k, v]) =>
          `<option value="${esc(k)}" ${String(selected) === k ? 'selected' : ''}>${esc(v)}</option>`,
      )
      .join('');
  const hooks = window.LighthouseEchoes;
  const cast = Object.fromEntries(
    ['crew', ...Object.keys(heroes)].map((id) => [id, world.who(id)]),
  );
  const without = (data, key) =>
    Object.fromEntries(Object.entries(data).filter(([k]) => k !== key));
  function incoming(row) {
    const { hook, id, f, done, choice, conflict } = row;
    const source = f.chapter.consequences[choice];
    return `<article class="ripple" data-echo="${id}"><span class="fine">${esc(f.location)} · ${esc(f.page.title)}</span>
     <h4>${esc(hook.title)}</h4>
     <p>${esc(source.if)}</p>
     ${
       conflict
         ? '<strong>Отмечены несовместимые исходы. Сверьте их в «Связях сюжета» перед игрой.</strong>'
         : done
           ? `<p><b>Сыграно · ${esc(world.who(done.actor))}</b> · ${esc(pages[done.at].page.title)}</p><p>${esc(hook.result)}</p>
      <p>${esc(done.note)}</p><button class="paper-action" data-unplay="${id}">Вернуть в игру</button>`
           : `<p>${esc(hook.offer)}</p><p class="offer">${esc(hook.result)}</p>
      <details><summary>Отметить после розыгрыша</summary>
      <form data-play-echo="${id}"><label>Кто сделал ход<select name="actor">${options(cast, 'crew')}</select></label>
      <label>Что решили или пообещали<input maxlength="240" name="memory" placeholder="Слова героев, имя или срок"></label>
      <button class="subtle">Запомнить ход</button></form></details>`
     }
     ${window.DecisionBook.button(f.index)}
    </article>`;
  }
  function bonds(data, frame) {
    const present = frame.chapter.number === 9 || frame.chapter.number === 12;
    const rows = [];
    for (const [id, v] of Object.entries(data.contacts)) {
      if (!present && !frame.chapter.people.includes(id)) continue;
      const ask = {
        trust: 'Предложите помощь в пределах того, что персонаж знает. Что он просит взамен?',
        wary: 'Сначала спросите, как команда поступит с прежней договорённостью. Оставьте другой путь.',
        neutral: 'Спросите о том, что изменилось с прошлой встречи.',
      };
      rows.push(
        `<p><b>${esc(people[id].name)}</b> · ${esc(world.signal(v, world.bonds))}. ${ask[v.tone]}</p>`,
      );
    }
    for (const [id, v] of Object.entries(data.shores)) {
      if (!present && frame.chapter.place !== id) continue;
      rows.push(
        `<p><b>${esc(window.Lantern.places[id].name)}</b> · ${esc(world.signal(v, world.standing))}. ${v.tone === 'trust' ? 'Дайте местному жителю предложить проводника.' : v.tone === 'wary' ? 'Предложите жителям назвать условие, при котором они готовы к пробе.' : ''}</p>`,
      );
    }
    if (!rows.length) return '';
    return `<details class="world-bonds" ${present ? '' : 'open'}><summary>Как вас встречают · ${rows.length}</summary>${rows.join('')}${present ? '<p>Не говорите за тех, кто не пришёл и не передавал слов.</p>' : ''}</details>`;
  }
  function postcards(data, actual) {
    const plan = window.TableCouncil.saved();
    const actions = plan && window.TableCouncil.status(plan) === 'closed' ? plan.actions : [];
    return Object.entries(cast)
      .map(([id, who]) => {
        const wish = data.party[id]?.wish;
        const replies = actual.filter((row) => data.played[row.id].actor === id);
        const deeds = actions.filter((a) => a.actor === id);
        const story = window.HeroScenes.postcard(id);
        if (!wish && !replies.length && !deeds.length && !story) return '';
        return `<article data-postcard="${id}" class="ripple"><h4>Открытка · ${esc(who)}</h4>
       ${wish ? `<p>${esc(wish)}</p>` : ''}
       ${story}
       ${deeds.map((a) => `<p><b>У Маяка</b> · ${esc(a.text)}</p>`).join('')}
       ${replies.map((row) => `<p>${esc(row.hook.letter)} ${esc(data.played[row.id].note)}</p>`).join('')}
       <b>${esc({ finn: 'Кто первым перейдёт по твоему мосту?', tess: 'Какое имя ты дашь новой дороге?', asya: 'Кто придёт в сад без приглашения?', crew: 'Что вы оставите на полке «Чайника»?' }[id])}</b></article>`;
      })
      .join('');
  }
  function mount(host, frame, refresh = () => {}) {
    const { page, chapter, index } = frame;
    const current = world.current();
    const trail = window.TableTrail.extension;
    const paths = trail.snapshot()?.paths ?? {};
    const choice = paths[index];
    const rows = world.changes(frame, current);
    const selected = chapter.consequences[choice];
    const actual = world.entries().filter((r) => !r.conflict && current.played[r.id]);
    const active = new Set(actual.map((r) => r.id));
    const played = Object.entries(current.played)
      .filter(([id]) => active.has(id))
      .map(([, row]) => row);
    const invitations = window.TableSpotlight.invitations(chapter, current, played);
    const letters = chapter.number === 12 ? postcards(current, actual) : '';
    const ties = bonds(current, frame);
    const todo = rows.filter((r) => !r.done).length;
    host.className = 'living-scene ledger';
    host.innerHTML = `${window.CouncilView.summary(frame)}${window.HeroScenes.moves(frame)}${ties}${rows.length ? `<details data-reactions ${todo ? 'open' : ''}><summary>Что вернулось · ${todo} в игре</summary>${rows.map(incoming).join('')}</details>` : ''}
     ${letters ? `<details data-epilogue open><summary>Ваша история</summary>${letters}</details>` : ''}
     ${invitations}
     <details data-link-choice ${selected ? 'open' : ''}><summary>Исход сцены${selected ? ' · выбран' : ''}</summary>
       <label>Что произошло<select data-outcome><option value="">Исход не выбран</option>${options(
         chapter.consequences.map((c) => c.if),
         choice,
       )}</select></label>
       <p>${selected ? esc(selected.then) : 'Выберите только то, что сыграли. Это изменит подсказки в следующих встречах.'}</p>
       ${selected ? `<span class="fine">Вернётся · ${hooks[chapter.key][choice].at.map((n) => window.Lantern.thumbs[n - 1].number).join(' · ')}</span>` : ''}
     </details>`;
    const draw = () => {
      if (host.isConnected) {
        mount(host, frame, refresh);
        refresh();
      }
    };
    host.querySelector('[data-outcome]').onchange = (e) => {
      const pick = e.target.value;
      e.target.value = String(choice ?? '');
      void exclusive(() => {
        const data = trail.snapshot() ?? { paths: {}, tasks: [], nights: [] };
        if (!trail.valid(data) || data.paths[index] !== choice)
          return tell('Исход изменился. Откройте сцену заново.');
        if (pick === '') data.paths = without(data.paths, String(index));
        else data.paths[index] = Number(pick);
        if (!trail.valid(data) || !write('trail', data)) return;
        draw();
        tell(pick === '' ? 'Связь снята' : 'Исход запомнен · ' + page.title);
      });
    };
    host.querySelectorAll('[data-play-echo]').forEach(
      (form) =>
        (form.onsubmit = (e) => {
          e.preventDefault();
          const { id, f, choice } = rows.find((r) => r.id === form.dataset.playEcho);
          world.promise(
            id,
            form.elements.actor.value,
            form.elements.memory.value.trim(),
            f.index,
            choice,
            frame,
            current,
            () => {
              draw();
              const list = host.querySelector('[data-reactions]');
              if (list) list.open = true;
              tell('Ход записан для эпилога');
            },
          );
        }),
    );
    host.querySelectorAll('[data-unplay]').forEach(
      (b) =>
        (b.onclick = () => {
          if (!window.confirm('Убрать запись этого хода и снова предложить его за столом?')) return;
          world.change(
            current,
            (d) => ({ ...d, played: without(d.played, b.dataset.unplay) }),
            draw,
          );
        }),
    );
  }
  window.LivingScenes = { mount, options, bonds };
})();
