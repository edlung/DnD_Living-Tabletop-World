(() => {
  const { el, esc, icon, panel, signed } = window.AtTable;
  const dice = window.LighthouseDiceAssets;
  const actors = {
    dm: 'Мастер',
    asya: 'Ася Вереск',
    tess: 'Тэс Быстрый Стежок',
    finn: 'Финн Меднолист',
  };
  const abilities = {
    str: 'Сила',
    dex: 'Ловкость',
    con: 'Телосложение',
    int: 'Интеллект',
    wis: 'Мудрость',
    cha: 'Харизма',
  };
  const skills = {
    perception: 'Внимательность',
    investigation: 'Анализ',
    insight: 'Проницательность',
    survival: 'Выживание',
    arcana: 'Магия',
    stealth: 'Скрытность',
    athletics: 'Атлетика',
    acrobatics: 'Акробатика',
    'sleight-of-hand': 'Ловкость рук',
    history: 'История',
    nature: 'Природа',
    religion: 'Религия',
    'animal-handling': 'Уход за животными',
    medicine: 'Медицина',
    deception: 'Обман',
    intimidation: 'Запугивание',
    performance: 'Выступление',
    persuasion: 'Убеждение',
  };
  const checks = { ...abilities, ...skills };
  let generation = 0,
    attempts = [],
    restore,
    inert = [];
  function valid(r) {
    return (
      r &&
      Object.keys(r).length === 6 &&
      ['actor', 'sides', 'modifier', 'check', 'faces', 'seed'].every((k) => Object.hasOwn(r, k)) &&
      typeof r.actor === 'string' &&
      typeof r.check === 'string' &&
      Object.hasOwn(actors, r.actor) &&
      (r.check === '' || (r.sides === 20 && Object.hasOwn(checks, r.check))) &&
      [4, 6, 8, 20].includes(r.sides) &&
      Array.isArray(r.faces) &&
      (r.faces.length === 1 || (r.faces.length === 2 && r.sides === 6)) &&
      Object.keys(r.faces).length === r.faces.length &&
      Array.from(r.faces).every((v) => Number.isInteger(v) && v >= 1 && v <= r.sides) &&
      Number.isInteger(r.modifier) &&
      Math.abs(r.modifier) <= 20 &&
      Number.isInteger(r.seed) &&
      r.seed >= 0 &&
      r.seed <= 0xffffffff
    );
  }
  function create(actor, sides = 20, count = 1, modifier = 0, check = '') {
    return {
      actor,
      sides,
      modifier,
      check,
      faces: Array.from({ length: count }, () => dice.rollValue(sides)),
      seed: crypto.getRandomValues(new Uint32Array(1))[0],
    };
  }
  function clear() {
    generation++;
    window.RollLink.stop();
    attempts.forEach((cancel) => cancel());
    attempts = [];
    const host = el('throw');
    const wasOpen = !host.hidden;
    host.hidden = true;
    host.replaceChildren();
    inert.forEach((e) => {
      e.inert = false;
    });
    inert = [];
    restore?.focus();
    restore = null;
    if (wasOpen) host.dispatchEvent(new Event('throw-end'));
  }
  // The receipt is authoritative even when the renderer cannot start or settle.
  function toss(surface, roll, index, reduced) {
    return new Promise((resolve) => {
      const face = roll.faces[index];
      let stage,
        finished = false;
      const timer = setTimeout(fallback, 6500);
      function finish() {
        finished = true;
        clearTimeout(timer);
        resolve();
      }
      function release() {
        stage?.dispose();
        stage = null;
      }
      function fallback() {
        if (finished) return;
        finish();
        const still = document.createElement('div');
        still.className = 'dice-stage';
        still.dataset.state = 'static';
        still.dataset.face = face;
        still.innerHTML = `<span class="stage-sample">${face}</span>`;
        surface.replaceWith(still);
        release();
      }
      attempts.push(() => {
        finish();
        release();
      });
      async function animate() {
        const engine = await dice.load();
        if (finished) return;
        stage = await engine.createStage(surface, roll.sides, roll.sides);
        if (finished) return release();
        if (!stage) return fallback();
        await stage.roll(face, null, reduced, finish, dice.randomSource(roll.seed + index));
      }
      void animate().catch(fallback);
    });
  }

  async function play(r, { tv = false, dc, route = 'Только я', ticket, title, practice } = {}) {
    if (!valid(r)) return;
    clear();
    const run = generation,
      host = el('throw'),
      total = r.faces.reduce((a, b) => a + b, r.modifier);
    const formula =
      (r.faces.length === 1 ? '' : r.faces.length) +
      'd' +
      r.sides +
      (r.modifier || r.check ? ' ' + signed(r.modifier) : '');
    const heading = checks[r.check] ?? ((!tv && title) || 'Бросок кубиков');
    const compare = !tv && Number.isInteger(dc) && window.TableSceneChecks;
    const verdict = compare ? compare.verdictFor(total, dc) : '';
    host.hidden = false;
    host.innerHTML = `<div class="throw-caption"><span class="fine pale">${esc(actors[r.actor])}</span>${tv ? '' : `<span role="status" data-roll-route>${esc(route)}</span>`}<h2 id="throw-title">${esc(heading)}</h2></div>
      <div class="throw-field" data-count="${r.faces.length}">${r.faces.map(() => dice.surface(r.sides)).join('')}</div>
      <div class="throw-receipt" role="status"><span class="roll-formula">Итог · <span class="fine pale">${formula}</span></span><strong data-roll-result>…</strong><span class="arithmetic"></span>${compare ? '<div class="roll-verdict"><span data-verdict></span><span data-margin></span></div>' : ''}</div>
      ${tv ? '' : `<button class="plate-button end-throw" aria-label="Закрыть результат">${icon('close')}Закрыть</button>`}`;
    if (!tv) {
      const update =
        !practice &&
        window.RollRecords.record(r, {
          title: heading,
          name: actors[r.actor],
          formula,
          total,
          route,
          verdict,
        });
      if (ticket)
        window.RollLink.watch(host.querySelector('[data-roll-route]'), ticket, route, update);
      restore = document.activeElement;
      inert = [...host.parentElement.children].filter(
        (e) => e !== host && e.id !== 'notice' && !e.inert,
      );
      inert.forEach((e) => {
        e.inert = true;
      });
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.setAttribute('aria-labelledby', 'throw-title');
      host.querySelector('button').onclick = clear;
      host.querySelector('button').focus();
      if (window.TableProjector?.active()) {
        const hide = document.createElement('button');
        hide.className = 'plate-button stop-tv';
        hide.dataset.stopTv = '';
        hide.textContent = 'Скрыть показ';
        hide.onclick = () => {
          window.TableProjector.hide();
          hide.hidden = true;
          host.querySelector('.end-throw').focus();
        };
        host.append(hide);
      }
    }
    const reduced = window.Lantern.quiet();
    await Promise.all(
      [...host.querySelectorAll('.dice-stage')].map((surface, i) => toss(surface, r, i, reduced)),
    );
    if (run !== generation) return;
    const result = host.querySelector('[data-roll-result]');
    result.textContent = total;
    result.dataset.total = total;
    host.querySelector('.arithmetic').textContent =
      (r.faces.length > 1 ? 'Грани ' : 'Грань ') +
      r.faces.join(' + ') +
      (r.modifier || r.check ? ' ' + signed(r.modifier) : '') +
      (r.modifier || r.check || r.faces.length > 1 ? ' = ' + total : '');
    if (compare) {
      host.querySelector('[data-verdict]').textContent = verdict;
      host.querySelector('[data-margin]').textContent = compare.margin(total, dc);
    }
    return true;
  }
  function audience(publicAvailable = true, why = '') {
    return `<fieldset><legend>Кто видит бросок</legend><div class="audience"><label><input type="radio" name="audience" value="self" checked> Только я</label><label><input type="radio" name="audience" value="table" ${publicAvailable ? '' : 'disabled'}> Всем на ТВ</label></div>
      <label class="public-time">Итог на ТВ<select name="duration">
      <option value="3100">3,1 с</option><option value="7000">7 с</option><option value="15000">15 с</option>
      </select></label>${why ? `<p class="form-note" role="status">${esc(why)}</p>` : ''}</fieldset>`;
  }
  // A blocked popup must not change the faces on a second submission.
  const pending = new WeakMap();
  function prepare(form, actor, sides, count, modifier, check = '') {
    const last = pending.get(form);
    if (
      last &&
      last.actor === actor &&
      last.sides === sides &&
      last.faces.length === count &&
      last.modifier === modifier &&
      last.check === check
    )
      return last;
    return create(actor, sides, count, modifier, check);
  }
  function submit(dialog, receipt, publish, dc, title) {
    if (!valid(receipt)) return;
    const form = dialog.querySelector('form');
    const shared = form.elements.audience.value === 'table';
    const packet = shared ? window.RollLink.packet(receipt, form.elements.duration.value) : null;
    const route = shared ? publish(packet) : 'Только я';
    if (!route) {
      pending.set(form, receipt);
      // The window manager knows why the attempt failed. Keep its explanation
      // beside the audience, even after the transient status has expired.
      let retry = form.querySelector('[data-roll-error]');
      if (!retry) {
        retry = document.createElement('p');
        retry.dataset.rollError = '';
        retry.setAttribute('role', 'alert');
        form.querySelector('[type="submit"]').before(retry);
      }
      const notice = dialog.querySelector('.panel-feedback');
      retry.textContent =
        (notice.textContent || 'Показ недоступен.') + ' Можно выбрать «Только я».';
      notice.textContent = '';
      form.elements.audience.forEach((input) =>
        input.addEventListener('change', () => retry.remove(), { once: true }),
      );
      form.querySelector('[type="submit"]').focus();
      return;
    }
    pending.delete(form);
    dialog.close();
    void play(receipt, { dc, route, ticket: packet?.id, title });
    return true;
  }
  function dieArt(sides, count) {
    if (sides === 20 || sides === 6)
      return `<i class="die-art" aria-hidden="true">${`<img src="art/item-d${sides}.webp" alt="">`.repeat(count)}</i>`;
    const facets =
      sides === 4
        ? '<path d="M24 4 45 38 18 45 3 35Z" fill="#9c6630"/><path d="M24 4 18 45 3 35Z" fill="#e2b670"/><path d="M24 4 45 38 18 45Z" fill="#926238"/>'
        : '<path d="M24 2 44 16 41 34 24 46 7 34 4 16Z" fill="#675133"/><path d="M24 2 44 16 4 16Z" fill="#e9c687"/><path d="M24 46 44 16 4 16Z" fill="#997046"/>';
    return `<i class="die-art"><svg aria-hidden="true" viewBox="0 0 48 48" stroke="#f4d8a2" stroke-linejoin="round">${facets}</svg></i>`;
  }
  function bonus(hero, key) {
    return hero.skills[key] ?? hero.abilities.find((v) => v.key === key)?.modifier;
  }
  function sheetChecks(hero) {
    const group = (title, names) =>
      `<optgroup label="${title}">${Object.entries(names)
        .map(([key, name]) => `<option value="${key}">${name} ${signed(bonus(hero, key))}</option>`)
        .join('')}</optgroup>`;
    return `<label class="check-choice sheet-check"><span>Бросок героя</span><select name="skill">
      <option value="">Свободный бросок</option>${group('Характеристики', abilities)}${group('Навыки', skills)}
    </select></label>`;
  }
  function composer({
    render = panel,
    actor,
    hero,
    publicAvailable = true,
    why = '',
    publish,
    sides = 20,
    count = 1,
    modifier = 0,
    weapon,
    selected = '',
    title = '',
  }) {
    const dialog = render(
      title || 'Кубики',
      `<form id="roll-form">${hero ? sheetChecks(hero) : ''}<fieldset><legend>Набор кубиков</legend><div class="die-choices">${[
        ['d20', 20, 1],
        ['d4', 4, 1],
        ['d6', 6, 1],
        ['d8', 8, 1],
        ['2d6', 6, 2],
      ]
        .map(
          ([name, s, n]) =>
            `<label><input type="radio" name="die" value="${name}" data-sides="${s}" data-count="${n}" ${s === sides && n === count ? 'checked' : ''}><span>${dieArt(s, n)}<b>${name}</b></span></label>`,
        )
        .join('')}</div></fieldset>
      <div class="mod-box"><label class="mod-label">Модификатор<input aria-describedby="die-range" type="number" name="modifier" value="${modifier}" step="1" min="-20" max="20" required></label><output id="die-range" aria-live="polite"></output></div>
      ${audience(publicAvailable, why)}
      <button class="solid" type="submit">${icon('dice')}Бросить</button></form>`,
    );
    const form = dialog.querySelector('form');
    const skill = form.elements.skill;
    if (skill) skill.value = selected;
    const amount = form.elements.modifier;
    const dieGroup = form.querySelector('fieldset');
    const output = form.querySelector('output');
    function preview() {
      const key = skill?.value;
      dieGroup.hidden = amount.disabled = amount.closest('label').hidden = !!key;
      if (key) {
        const mod = bonus(hero, key);
        output.textContent = `${hero.name} · d20 ${signed(mod)} · Итог от ${1 + mod} до ${20 + mod}`;
        return;
      }
      const die = form.querySelector('[name="die"]:checked');
      const value = amount.valueAsNumber;
      const count = Number(die.dataset.count);
      const faces = Number(die.dataset.sides);
      output.textContent = amount.validity.valid
        ? die.value +
          (value ? ' ' + signed(value) : '') +
          ' · Итог от ' +
          (count + value) +
          ' до ' +
          (count * faces + value)
        : 'Введите целое число от −20 до +20';
    }
    if (!title)
      window.RollRecords.attach(dialog, actor, (roll, previous) => {
        if (window.EffectRolls?.repeat(roll)) return;
        if (skill) skill.value = roll.check;
        form.elements.die.value =
          (roll.faces.length === 1 ? '' : roll.faces.length) + 'd' + roll.sides;
        amount.value = roll.check ? 0 : roll.modifier;
        title = previous.startsWith('Урон · ') ? previous : '';
        dialog.querySelector('.panel-head h2').textContent = title || 'Кубики';
        form.elements.audience.value = 'self';
        form.querySelector('[data-roll-error]')?.remove();
        preview();
      });

    const syncWeapon = weapon ? window.EffectRolls.bind(dialog, form, actor, weapon) : null;
    function update() {
      if (!form.isConnected) return;
      if (skill) {
        hero = window.GrowthStats.current(actor);
        for (const opt of skill.options)
          if (opt.value) opt.textContent = checks[opt.value] + ' ' + signed(bonus(hero, opt.value));
      }
      syncWeapon?.();
      preview();
    }
    if (skill || weapon) {
      window.addEventListener('inventory-change', update);
      dialog.addEventListener(
        'close',
        () => window.removeEventListener('inventory-change', update),
        { once: true },
      );
    }
    form.oninput = () => {
      syncWeapon?.();
      preview();
    };
    if (skill)
      skill.onchange = () => {
        title = '';
        dialog.querySelector('.panel-head h2').textContent = 'Кубики';
        form.querySelector('[data-roll-error]')?.remove();
        form.elements.audience.value = 'self';
        preview();
      };
    syncWeapon?.();
    preview();
    form.onsubmit = (e) => {
      e.preventDefault();
      if (syncWeapon && !syncWeapon()) return;
      if (skill?.value) {
        hero = window.GrowthStats.current(actor);
        const check = skill.value;
        submit(dialog, prepare(form, actor, 20, 1, bonus(hero, check), check), publish);
        return;
      }
      const die = form.querySelector('[name="die"]:checked');
      const receipt = prepare(
        form,
        actor,
        Number(die.dataset.sides),
        Number(die.dataset.count),
        Number(form.elements.modifier.value),
      );
      if (weapon) window.EffectRolls.record(receipt, weapon);
      submit(dialog, receipt, publish, undefined, title);
    };
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el('throw').hidden && el('throw').querySelector('.end-throw')) {
      e.preventDefault();
      clear();
    }
  });
  window.TableRolls = {
    abilities,
    bonus,
    skills,
    checks,
    valid,
    create,
    prepare,
    audience,
    submit,
    composer,
    play,
    clear,
  };
})();
