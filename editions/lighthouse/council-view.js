// Private table, opened from the desk. Nothing in this module sends a frame.
(() => {
  const { esc, tell } = window.AtTable;
  const { signals, projects, stances } = window.CouncilStories;
  const C = window.TableCouncil;
  const heroes = window.LighthouseHeroes;
  const { options } = window.LivingScenes;
  const actors = {
    '': 'Кто взялся?',
    ...Object.fromEntries(C.ids.map((id) => [id, heroes[id].name])),
  };
  const dispute =
    '<p data-disputed class="accord-warning">План расходится со связями главы XI. Сверьте «Исход сцены» в «Связях сюжета». До сверки план не попадёт в эпилог.</p>';
  const buttons = (obj, attr, chosen) =>
    Object.entries(obj)
      .map(
        ([k, v], i) => `<button type="button" data-${attr}="${k}" aria-pressed="${k === chosen}">
   <span class="bearing" aria-hidden="true">${k === chosen ? '✓' : i + 1}</span>${esc(v.label)}</button>`,
      )
      .join('');
  function proposals(d) {
    return `<details class="proposals" ${d ? '' : 'open'}><summary>${d ? 'Сравнить или сменить проект' : 'Пять путей · выберите предложение'}</summary>
  <div class="plan-cards">${Object.entries(projects)
    .map(
      ([k, v]) => `<button data-proposal="${k}" aria-pressed="${d?.plan === k}">
   <strong>${d?.plan === k ? '✓ ' : ''}${esc(v.label)}</strong>
   <span>${esc(v.gift)}</span><span class="plan-cost">${esc(v.cost)}</span></button>`,
    )
    .join('')}</div></details>`;
  }
  function voices(d) {
    return `<details data-deliberate open><summary>Слово по кругу · <span data-spoken></span> из 3</summary>
   <p>Спросите, что важно сохранить каждому. Можно передать слово. Большинство ничего не решает за команду.</p>
   <div class="plan-roles">${C.ids
     .map((id) => {
       const h = heroes[id],
         v = d.voices[id];
       return `<section><h4><img src="art/portrait-${id}.webp" alt="">${esc(h.name)}</h4>
    <label>Мнение<select data-voice="${id}">${options(stances, v.stance)}</select></label>
    <label>Слова героя<input maxlength="160" data-reason="${id}" value="${esc(v.reason)}"></label></section>`;
     })
     .join('')}</div></details>`;
  }
  function witnesses() {
    const world = window.TableWorld;
    const log = world.current().played;
    const records = world
      .entries()
      .filter((r) => !r.conflict && r.f.chapter.number < 9 && log[r.id]);
    if (!records.length) return '';
    return `<details data-witnesses><summary>Чем подкрепить предложение · ${records.length}</summary>
    <p>Выберите одно сыгранное событие. Спросите, что изменилось с тех пор. Свежий сигнал нужно увидеть самим.</p>
    ${records.map(({ id, hook }) => `<p><b>${esc(hook.title)}</b> · ${esc(world.who(log[id].actor))}<br>${esc(log[id].note || hook.result)}</p>`).join('')}</details>`;
  }
  function spoken(d) {
    const words = C.ids.filter((id) => d.voices[id].stance || d.voices[id].reason.trim());
    if (!words.length) return '';
    return `<details><summary>Что говорили на совете</summary>${words
      .map((id) => {
        const { stance, reason } = d.voices[id];
        return `<p><b>${esc(heroes[id].name)}</b> · ${esc(stances[stance])} ${esc(reason)}</p>`;
      })
      .join('')}</details>`;
  }
  function questions(d) {
    const ask = C.ids.filter((id) => d.voices[id].stance === 'amend');
    return ask
      .map(
        (id) =>
          `<p data-amendment="${id}"><b>${esc(heroes[id].name)} · поправка</b><br>${d.voices[id].reason ? esc(d.voices[id].reason) + '<br>' : ''}Что получилось изменить? О чём ещё придётся договориться?</p>`,
      )
      .join('');
  }
  function trial(d) {
    if (d.plan === 'harbor')
      return '<p>Минуту не трогают, кольца остаются в покое. Свежая новость для этого не нужна.</p>';
    const t = d.trial;
    const s = signals[t?.signal];
    const r = C.response(d);
    return `<section class="signal-test"><h3>Одна свежая новость</h3>
   <p>Волна, росток, колокольчик или стрелка: у каждого кольца свой знак. Спросите, кто что видел на островах в пути. Подойдёт и то, что заметили прямо у пульта.</p>
   <div class="accord-options">${buttons(signals, 'signal', t?.signal)}</div>
   ${
     s
       ? `<label>${esc(s.hint)}<input data-observed maxlength="160" value="${esc(t.observed)}" placeholder="Что заметила команда"></label>
    <blockquote>${esc(s.scene)}</blockquote>
    <div class="accord-options">${buttons([...s.responses.map((v) => ({ label: v[0] })), { label: 'Наш способ' }], 'response', String(t.response))}</div>
    ${t.response === 2 ? `<label>Как поступили и чем заплатили<input data-other maxlength="160" value="${esc(t.other)}"></label>` : r ? `<p class="plan-cost" role="status">${esc(r[1])}</p>` : ''}`
       : ''
   }</section>`;
  }
  function duties(d) {
    return `<h3>Три действия команды</h3><p>Фиксируйте только сыгранное. Один герой может взять несколько действий. Любой вправе попросить помощи.</p>
  ${projects[d.plan].tasks
    .map(
      (task, i) => `<section class="plan-duty">
    <label>${i + 1} · ${esc(task)}<select data-duty="${i}">${options(actors, d.actions[i].actor)}</select></label>
    <label>Что сделал герой<input data-deed="${i}" maxlength="160" value="${esc(d.actions[i].text)}"></label></section>`,
    )
    .join('')}`;
  }
  function receipt(d) {
    const r = C.response(d);
    return `<article class="plan-ink" data-ratified><span class="fine">Решение у Маяка</span><h3>${esc(C.label(d))}</h3>
  ${r ? `<p><b>${esc(signals[d.trial.signal].label)}</b> · ${esc(d.trial.observed)}</p><p>${esc(r[0])} · ${esc(r[1])}</p>` : ''}
  ${d.actions.map((a, i) => `<p><b>${esc(heroes[a.actor].name)}</b> · ${esc(projects[d.plan].tasks[i])}<br>${esc(a.text)}</p>`).join('')}</article>`;
  }
  function summary(frame) {
    if (frame.chapter.number < 9) return '';
    const d = C.saved();
    if (!d)
      return frame.chapter.number === 9
        ? '<p class="plan-note">В разделе «Совет» можно сравнить проекты и записать мнения героев.</p>'
        : '';
    if (C.status(d) === 'conflict') return dispute;
    if (d.seal && frame.chapter.number === 12) {
      const r = C.response(d);
      return `<details data-landfall open><summary>Первое утро · ${esc(C.label(d))}</summary>
    <p>${esc(projects[d.plan].dawn)}</p>
    ${r ? `<blockquote class="echo-memory">${esc(d.trial.observed)}</blockquote>${d.trial.response === 2 ? `<p>${esc(r[1])}</p>` : ''}<p>${esc(r[2])}</p>` : ''}
    ${questions(d)}</details>`;
    }
    return `<p class="plan-note">${d.seal ? 'Итог' : 'Предложение'} · ${esc(C.label(d))}. ${d.seal ? 'Подробности в разделе «Совет».' : 'Продолжите в «Стол → Совет».'}</p>`;
  }
  function mount(area, frame, visit, show) {
    const n = frame.chapter.number;
    const handouts = Object.entries({
      plans: 'Три предложения',
      'four-rings': 'Четыре сигнала',
    }).filter(([id]) => frame.chapter.handouts.includes('handout-' + id));
    const draft = C.draft();
    let base = draft ? draft.base : C.saved();
    let d = structuredClone(draft?.value ?? base);
    const find = (s) => area.querySelector(s);
    const all = (s) => area.querySelectorAll(s);
    function draw(focus) {
      const conflict = d && C.status(d) === 'conflict';
      area.innerHTML = `<section class="council" data-council>
    <span class="fine">Совет островов · IX — XII</span>
    <h3>${d ? esc(C.label(d)) : 'В какую дверь выйдет шторм?'}</h3>
    ${handouts.length ? `<div class="ledger-tools">${handouts.map(([id, title]) => `<button class="paper-action" data-offer-tv="${id}">К показу · ${title}</button>`).join('')}</div>` : ''}
    ${witnesses()}
    ${conflict ? dispute : ''}
    ${
      d?.seal
        ? receipt(d) +
          spoken(d) +
          `<button data-revise-plan class="paper-action">Вернуть план на обсуждение</button>`
        : `
    <p>${d ? esc(projects[d.plan].gift) + ' ' + esc(projects[d.plan].cost) : 'Сначала прочитайте три двери и спросите, кто за каждую заплатит. Вернуться к этому разговору можно и после осмотра Маяка.'}</p>
    ${proposals(d)}
    ${
      d
        ? `${d.plan === 'custom' ? `<label>Название вашего проекта<input data-custom maxlength="80" value="${esc(d.custom)}"></label>` : ''}
    ${voices(d)}
    ${n >= 11 ? trial(d) + duties(d) : '<p>В главе XI выберите новость и отметьте поступки команды. На совете достаточно сохранить предложение.</p>'}
    <footer class="ledger-tools">
    <button class="subtle" data-save-plan>Сохранить план</button>
    <button class="paper-action" data-drop-plan>Сбросить правки</button>
    ${n === 11 ? '<button class="solid" data-confirm-plan>Подтвердить итог главы XI</button>' : n === 12 ? '<button class="paper-action" data-return-to-beacon>К решению у Маяка</button>' : ''}
    </footer><p tabindex="-1" data-plan-status role="status"></p>`
        : ''
    }`
    }</section>`;
      for (const [id] of handouts) find('[data-offer-tv="' + id + '"]').onclick = () => show(id);
      const commit = (mode) =>
        C.save(base, d, mode, (value) => {
          base = value;
          d = structuredClone(value);
          if (!area.isConnected) return;
          draw(
            mode === 'confirm'
              ? '[data-revise-plan]'
              : mode === 'revise'
                ? '[data-deliberate] summary'
                : '[data-plan-status]',
          );
          tell(mode === 'confirm' ? 'Итог записан для эпилога' : 'План сохранён');
        });
      const bind = (s, fn) => {
        const b = find(s);
        if (b) b.onclick = fn;
      };
      bind('[data-revise-plan]', () => commit('revise'));
      bind('[data-save-plan]', () => commit('save'));
      bind('[data-confirm-plan]', () => commit('confirm'));
      bind('[data-return-to-beacon]', () =>
        visit(window.Lantern.pages.filter((p) => p.chapter.key === 'lighthouse').at(-1).index),
      );
      bind('[data-drop-plan]', () => {
        if (!window.confirm('Отменить несохранённые правки совета?')) return;
        C.discard();
        mount(area, frame, visit, show);
      });
      function refresh() {
        find('[data-spoken]').textContent = String(
          Object.values(d.voices).filter((v) => v.stance).length,
        );
        const dirty = Boolean(C.draft());
        const missing = C.missing(d);
        find('[data-save-plan]').disabled = !dirty;
        find('[data-drop-plan]').hidden = !dirty;
        const button = find('[data-confirm-plan]');
        if (button) button.disabled = Boolean(missing || conflict);
        find('[data-plan-status]').textContent = [
          dirty ? 'Черновик этой вкладки' : 'План сохранён',
          button && !conflict ? missing : '',
        ]
          .filter(Boolean)
          .join(' · ');
      }
      function change(selector) {
        C.remember(base, d);
        if (selector) draw(selector);
        else refresh();
      }
      all('[data-proposal]').forEach(
        (b) =>
          (b.onclick = () => {
            const id = b.dataset.proposal;
            if (id === d?.plan) return;
            if (
              d &&
              !window.confirm(
                'Сменить проект? Для него нужно заново собрать мнения, провести пробу и распределить действия. До сохранения можно сбросить правки.',
              )
            )
              return;
            d = C.blank(id);
            change('[data-deliberate] summary');
          }),
      );
      if (d && !d.seal) {
        const input = (s, fn) => {
          const field = find(s);
          if (field)
            field.oninput = () => {
              fn(field.value);
              change();
            };
        };
        input('[data-custom]', (v) => (d.custom = v));
        for (const id of C.ids) {
          input('[data-voice=' + id + ']', (v) => (d.voices[id].stance = v));
          input('[data-reason=' + id + ']', (v) => (d.voices[id].reason = v));
        }
        all('[data-signal]').forEach(
          (b) =>
            (b.onclick = () => {
              const signal = b.dataset.signal;
              if (signal === d.trial?.signal) return;
              if (
                d.trial &&
                (d.trial.observed || d.trial.response !== null) &&
                !window.confirm('Сменить сигнал и начать пробу заново?')
              )
                return;
              d.trial = { signal, observed: '', response: null, other: '' };
              change('[data-signal=' + signal + ']');
            }),
        );
        all('[data-response]').forEach(
          (b) =>
            (b.onclick = () => {
              const response = Number(b.dataset.response);
              if (d.trial.response === response) return;
              if (
                d.trial.other &&
                !window.confirm('Заменить собственное решение предложенным способом?')
              )
                return;
              d.trial.response = response;
              d.trial.other = '';
              change('[data-response="' + response + '"]');
            }),
        );
        input('[data-observed]', (v) => (d.trial.observed = v));
        input('[data-other]', (v) => (d.trial.other = v));
        for (const i of [0, 1, 2]) {
          input('[data-duty="' + i + '"]', (v) => (d.actions[i].actor = v));
          input('[data-deed="' + i + '"]', (v) => (d.actions[i].text = v));
        }
        refresh();
      }
      if (focus) {
        const b = find(focus);
        b?.focus({ preventScroll: true });
        b?.scrollIntoView({ block: 'nearest' });
      }
    }
    draw();
  }
  window.CouncilView = { mount, summary };
})();
