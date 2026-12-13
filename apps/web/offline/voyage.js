// Explicit stops and personal stakes. Browsing a chapter never visits it.
(() => {
  const { esc, tell } = window.AtTable;
  const world = window.TableWorld;
  const { places, pages } = window.Lantern;
  const { people } = window.Lighthouse;
  const heroes = window.LighthouseHeroes;
  const { options } = window.LivingScenes;
  function mount(area, f, visit) {
    let data = world.current();
    const here = f.chapter.place;
    area.innerHTML = `<div class="desk-grid">
     <section><h3>Путь команды</h3>
     <p>Уточните, где вы уже побывали. В атласе появится пройденный путь. Листание книги его не меняет.</p>
     <div data-itinerary></div>
     <h3>Договорённости</h3><p>Отметьте, как персонажи и жители относятся к команде. Напомните, почему. Их реакция появится в сценах и на совете.</p>
     <div data-contacts></div></section>
     <section><h3>Сверить с игроками</h3>
     <p>Спросите каждого о здоровье, состоянии и личной цели. Эти отметки видит только мастер. Листы игроков меняются отдельно.</p>
     <form data-party>${Object.entries(heroes)
       .map(([id, h]) => {
         const info = data.party[id];
         return `<fieldset><legend>${esc(h.name)}</legend><p>${esc(h.motive)}</p>
         <label>Здоровье из ${h.hp}<input type="number" min="0" max="${h.hp}" name="hp-${id}" placeholder="Не сверяли" value="${info?.hp ?? ''}"></label>
         <label>Состояние<input name="state-${id}" maxlength="80" value="${esc(info?.state)}"></label>
         <label>Личная цель или обещание<input name="wish-${id}" maxlength="240" value="${esc(info?.wish)}"></label></fieldset>`;
       })
       .join('')}<button class="solid">Сохранить сводку</button></form>
     </section></div>`;
    function update(mutate, draw) {
      world.change(data, mutate, (next) => {
        data = next;
        if (area.isConnected) {
          draw();
          tell('Изменения сохранены');
        }
      });
    }
    const form = area.querySelector('[data-party]');
    form.onsubmit = (e) => {
      e.preventDefault();
      const party = {};
      for (const id of Object.keys(heroes)) {
        const hp = form.elements['hp-' + id];
        const state = form.elements['state-' + id].value.trim();
        const wish = form.elements['wish-' + id].value.trim();
        if (hp.value || state || wish)
          party[id] = { hp: hp.value === '' ? null : hp.valueAsNumber, state, wish };
      }
      update(
        (d) => ({ ...d, party }),
        () => {},
      );
    };
    const plan = area.querySelector('[data-itinerary]');
    function drawRoute() {
      const { route, opened } = data;
      const visited = route.map((i) => pages[i].chapter.place);
      plan.innerHTML = `<div class="log-route">${route.map((index, i) => `<button class="paper-action" data-stop="${index}">${i + 1} · ${esc(pages[index].location)}</button>`).join('') || '<p>Остановок пока нет.</p>'}</div>
      <div class="ledger-tools"><button class="subtle" data-arrived ${visited.at(-1) === here ? 'disabled' : ''}>Отметить прибытие · ${esc(f.location)}</button>
      <button class="paper-action" data-sail-back ${route.length ? '' : 'disabled'}>Отменить остановку</button></div>
      <details><summary>Известные места · ${opened.length}</summary>
        <p>Места на пути отмечены автоматически. Остальные можно открыть по подсказке.</p>
        ${Object.entries(places)
          .map(
            ([key, p]) =>
              `<label class="shore"><input type="checkbox" data-known="${key}" ${opened.includes(key) ? 'checked' : ''} ${visited.includes(key) ? 'disabled' : ''}> ${esc(p.name)}</label>`,
          )
          .join('')}</details>`;
      plan
        .querySelectorAll('[data-stop]')
        .forEach((b) => (b.onclick = () => visit(Number(b.dataset.stop))));
      plan.querySelector('[data-arrived]').onclick = () =>
        update((d) => {
          if (d.route.length >= 120) return tell('В маршруте уже 120 остановок.');
          if (!d.opened.includes(here)) d.opened.push(here);
          d.route.push(f.index);
          return d;
        }, drawRoute);
      plan.querySelector('[data-sail-back]').onclick = () =>
        update((d) => {
          d.route.pop();
          return d;
        }, drawRoute);
      plan.querySelectorAll('[data-known]').forEach(
        (b) =>
          (b.onchange = () => {
            const on = b.checked,
              k = b.dataset.known;
            b.checked = !on;
            update(
              (d) => ({ ...d, opened: on ? [...d.opened, k] : d.opened.filter((v) => v !== k) }),
              drawRoute,
            );
          }),
      );
    }
    const contact = area.querySelector('[data-contacts]');
    const names = {
      contacts: Object.fromEntries([...world.cast].map((id) => [id, people[id].name])),
      shores: Object.fromEntries(Object.entries(places).map(([k, p]) => [k, p.name])),
    };
    contact.innerHTML = `<form><label>Участник или место<select name="subject">${Object.entries(
      names,
    )
      .map(
        ([group, ids]) =>
          `<optgroup label="${group === 'contacts' ? 'Персонажи' : 'Места'}">${Object.entries(ids)
            .map(([id, name]) => `<option value="${group}/${id}">${esc(name)}</option>`)
            .join('')}</optgroup>`,
      )
      .join('')}</select></label>
     <label>Отношение<select name="tone"></select></label>
     <label>Что запомнили<input name="reason" maxlength="240"></label><button class="subtle">Сохранить отношение</button></form><div data-ledger></div>`;
    const deal = contact.querySelector('form');
    const { subject, tone, reason } = deal.elements;
    const labels = (g) => (g === 'contacts' ? world.bonds : world.standing);
    subject.value = 'contacts/' + f.chapter.people[0];
    subject.onchange = () => {
      const [g, id] = subject.value.split('/');
      tone.innerHTML = options({ '': 'Нет отметки', ...labels(g) }, data[g][id]?.tone ?? '');
      reason.value = data[g][id]?.reason ?? '';
    };
    function list() {
      contact.querySelector('[data-ledger]').innerHTML = Object.keys(names)
        .flatMap((g) =>
          Object.entries(data[g]).map(
            ([id, v]) => `<p><b>${esc(names[g][id])}</b> · ${esc(world.signal(v, labels(g)))}</p>`,
          ),
        )
        .join('');
    }
    deal.onsubmit = (e) => {
      e.preventDefault();
      const [g, id] = subject.value.split('/');
      const info = { tone: tone.value, reason: reason.value.trim() };
      if (info.reason && !info.tone) return tell('Выберите отношение или очистите заметку.');
      update((d) => {
        if (info.tone) d[g][id] = info;
        else d[g] = Object.fromEntries(Object.entries(d[g]).filter(([k]) => k !== id));
        return d;
      }, list);
    };
    drawRoute();
    subject.onchange();
    list();
  }
  window.TableVoyage = { mount };
})();
