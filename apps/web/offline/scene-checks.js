(() => {
  const { esc, icon, panel, signed } = window.AtTable;
  const rolls = window.TableRolls;
  const heroes = window.LighthouseHeroes;
  const option = (value, label) => `<option value="${esc(value)}">${esc(label)}</option>`;

  // One private, transient reminder per scene. It becomes a decision only at the DM's request.
  const verdictFor = (total, dc) => `Сл ${dc} · ${total >= dc ? 'Успех' : 'Неудача'}`;
  function margin(total, dc) {
    const delta = total - dc;
    if (delta === 0) return 'Ровно по сложности';
    return delta < 0 ? 'Не хватило ' + -delta : 'Выше сложности на ' + delta;
  }
  function threshold(modifier, dc) {
    const target = dc - modifier;
    if (target > 20) return 'Даже 20 на d20 не хватит';
    return target <= 1 ? 'Подойдёт любая грань d20' : 'Для успеха на d20 нужно ' + target + '+';
  }
  const recent = new Map();
  function remember(page, { actor, key, dc, modifier }, total, origin) {
    const text = `${heroes[actor].name} · ${rolls.checks[key]} · ${total - modifier} ${signed(modifier)} = ${total} · ${verdictFor(total, dc)}`;
    recent.set(page.key, { text, origin, detail: margin(total, dc), failed: total < dc });
  }
  function render(area, page, focus = false) {
    hint(area, page);
    const last = recent.get(page.key);
    if (!last) return;
    area.querySelector('[data-recent-check]')?.remove();
    const card = document.createElement('aside');
    card.dataset.recentCheck = '';
    card.tabIndex = -1;
    card.innerHTML = `<span class="fine">Последняя проверка · ${last.origin}</span><strong>${esc(last.text)}</strong><span class="check-margin">${last.detail}</span>
      ${last.failed ? `<p>${esc(page.failForward)}</p>` : ''}
      <button type="button" class="paper-action" data-add-result>Добавить к решению</button>
      <span role="status"></span>`;
    area.querySelector('.guide-tools').after(card);
    const note = area.querySelector('textarea');
    const message = card.querySelector('[role="status"]');
    card.querySelector('[data-add-result]').onclick = () => {
      const value = note.value;
      if (!value.split('\n').includes(last.text)) {
        const text = value + (value && !value.endsWith('\n') ? '\n' : '') + last.text;
        if (text.length > note.maxLength) {
          message.textContent = 'Недостаточно места в записи. Сократите текст решения.';
          return;
        }
        note.value = text;
        note.dispatchEvent(new Event('input', { bubbles: true }));
      }
      note.focus({ preventScroll: true });
      note.setSelectionRange(note.value.length, note.value.length);
      area.scrollTop = area.scrollHeight;
    };
    if (focus) {
      area.scrollTop = 0;
      card.focus({ preventScroll: true });
    }
  }
  // Only a matching, explicitly shared sheet roll can be offered. Never infer
  // its scene from the public TV artwork, which the DM can leave unchanged.
  const offers = new Set();
  const lifetime = 120000;
  const eligible = (item) =>
    offers.has(item) &&
    item.expires > Date.now() &&
    rolls.bonus(window.GrowthStats.current(item.roll.actor), item.roll.check) ===
      item.roll.modifier;
  const checkIndex = (page, item) =>
    page.check.options.findIndex(({ check }) => (check.skill ?? check.ability) === item.roll.check);
  const history = [];
  const log = (roll, shown) => () => {
    const item = shown?.();
    const total = roll.faces.reduce((sum, face) => sum + face, roll.modifier);
    const name = heroes[roll.actor]?.name ?? 'Мастер';
    const test = roll.check ? rolls.checks[roll.check] : roll.faces.length + 'd' + roll.sides;
    const math = roll.faces.join(' + ') + (roll.modifier ? ' ' + signed(roll.modifier) : '');
    history.unshift({ item, label: name + ' · ' + test + ' · ' + math + ' = ' + total });
    if (history.length > 12) history.pop();
    refresh();
  };
  function available(page) {
    return [...offers]
      .reverse()
      .filter(
        (item) =>
          eligible(item) &&
          (page.check.options.length ? checkIndex(page, item) !== -1 : page.manualDcs.length),
      );
  }
  const latest = (page) => available(page)[0];
  function hint(area, page) {
    const button = area.querySelector('.guide-tools [data-dice]');
    if (!button) return;
    const item = latest(page);
    area.querySelector('[data-offer-hint]')?.remove();
    if (!item) {
      button.removeAttribute('data-shared');
      button.removeAttribute('aria-description');
      button.removeAttribute('title');
      return;
    }
    const { roll } = item;
    button.dataset.shared = 'ТВ';
    button.title = `Бросок с ТВ · ${heroes[roll.actor].name} · ${rolls.checks[roll.check]} · ${item.total}`;
    button.setAttribute('aria-description', button.title);
    const hint = document.createElement('button');
    hint.className = 'paper-action';
    hint.dataset.offerHint = '';
    hint.type = 'button';
    hint.textContent = button.title + ' · Сверить';

    button.closest('.guide-tools').after(hint);
  }
  let epoch = 0;
  function refresh() {
    document.querySelector('[data-desk-rolls]')?.dispatchEvent(new Event('shared-check'));
    document
      .querySelector('#roll-form.scene-roll, #page-body')
      ?.dispatchEvent(new Event('shared-check'));
  }
  function remove(item) {
    clearTimeout(item.timer);
    offers.delete(item);
  }
  function forget() {
    epoch++;
    offers.forEach(remove);
    refresh();
  }
  function capture(roll) {
    if (
      !rolls.valid(roll) ||
      !roll.check ||
      !Object.hasOwn(heroes, roll.actor) ||
      rolls.bonus(window.GrowthStats.current(roll.actor), roll.check) !== roll.modifier
    )
      return;
    const current = epoch;
    return () => {
      if (current !== epoch) return;
      const item = { roll, total: roll.faces[0] + roll.modifier, expires: Date.now() + lifetime };
      item.timer = setTimeout(() => {
        remove(item);
        refresh();
      }, lifetime);
      if (offers.size >= 12) remove(offers.values().next().value);
      offers.add(item);
      return item;
    };
  }
  function open(page, publish, preferred) {
    const printed = page.check.options;
    const manual = printed.length === 0;
    if (manual && !page.manualDcs.length) return;
    const choices = manual
      ? option('', 'Выберите проверку') +
        Object.entries(rolls.checks)
          .map(([key, name]) => option(key, name))
          .join('')
      : printed
          .map(({ check, dc }, i) =>
            option(i, `${rolls.checks[check.skill ?? check.ability]} · Сл ${dc}`),
          )
          .join('');
    const dialog = panel(
      'Проверка сцены',
      `<form id="roll-form" class="scene-roll">
      <details class="scene-condition"><summary>Условие проверки</summary><p>${esc(page.check.line)}</p></details>
      <aside class="shared-check" aria-live="polite" hidden></aside>
      <label class="check-choice">Герой<select name="actor">${Object.entries(heroes)
        .map(([id, hero]) => option(id, hero.name))
        .join('')}</select></label>
      <label class="check-choice">Проверка<select name="check">${choices}</select></label>
      ${manual ? `<label class="check-choice">Сложность<select name="dc">${page.manualDcs.map((dc) => option(dc, 'Сл ' + dc)).join('')}</select></label>` : ''}
      <div class="scene-formula"><output aria-live="polite"></output><span data-threshold></span>
      <label><input type="checkbox" name="reported"> Ввести бросок вручную</label></div>
      ${rolls.audience()}
      <fieldset class="reported-check" hidden>
        <div class="entry-row"><select name="entryMode" aria-label="Что вводите">
          <option value="total">Итог с бонусом</option><option value="face">Грань d20</option>
        </select><input name="total" type="number" step="1" required disabled aria-label="Итог с бонусом" aria-describedby="total-range"></div>
        <small id="total-range" role="status"></small></fieldset>
      <button class="solid" type="submit">${icon('dice')}Бросить</button></form>`,
    );
    const form = dialog.querySelector('form');
    const compact = window.matchMedia(
      '(max-height: 670px), (max-width: 639px) and (max-height: 869px)',
    );
    const condition = form.querySelector('.scene-condition');
    const fit = () => (condition.open = !compact.matches);
    fit();
    compact.addEventListener('change', fit);
    dialog.addEventListener('close', () => compact.removeEventListener('change', fit), {
      once: true,
    });
    function selection() {
      const actor = form.elements.actor.value;
      const hero = window.GrowthStats.current(actor);
      const selected = form.elements.check.value;
      const printedOption = manual ? null : printed[Number(selected)];
      const key = manual ? selected : (printedOption.check.skill ?? printedOption.check.ability);
      const dc = manual ? Number(form.elements.dc.value) : printedOption.dc;
      const modifier = rolls.bonus(hero, key);
      return { actor, key, dc, modifier };
    }
    const { reported, total, entryMode } = form.elements;
    const submit = form.querySelector('[type=submit]');
    const normal = submit.innerHTML;
    const shared = form.querySelector('.shared-check');
    let chosen, draft;
    function restoreDraft(expired) {
      chosen = null;
      if (draft?.reported || !expired) {
        form.elements.actor.value = draft.actor;
        form.elements.check.value = draft.check;
        if (manual) form.elements.dc.value = draft.dc;
        reported.checked = draft.reported;
        entryMode.value = draft.mode;
        total.value = draft.value;
      } else total.value = '';
      draft = null;
      preview();
      if (expired && dialog.open)
        window.AtTable.tell('Бросок с ТВ уже недоступен. Можно ввести число вручную.');
    }
    function suggest() {
      if (chosen && !eligible(chosen)) restoreDraft(true);
      const choices = available(page);
      const item = chosen || (choices.includes(preferred) ? preferred : choices[0]);
      form.classList.toggle('using-shared', Boolean(chosen));
      shared.hidden = !item;
      shared.replaceChildren();
      if (!item) return;
      const { roll } = item;
      const action = chosen
        ? draft.reported
          ? 'Вернуться к вводу'
          : 'Отменить выбор'
        : 'Использовать бросок';
      shared.innerHTML = `<div><strong>${chosen ? 'Выбран бросок' : 'Бросок с ТВ'} · ${esc(heroes[roll.actor].name)}</strong>
        <span>${esc(rolls.checks[roll.check])} · ${roll.faces[0]} ${signed(roll.modifier)} = ${item.total}</span>
        ${chosen && !manual ? `<span>Сл ${selection().dc} · Только мастеру</span>` : ''}</div>
        <button class="paper-action" type="button" data-public-check>${action}</button>`;
      if (!chosen && choices.length > 1) {
        const picker = document.createElement('select');
        picker.setAttribute('aria-label', 'Выбрать показанный бросок');
        picker.innerHTML = choices
          .map(({ roll, total }, i) =>
            option(
              i,
              '№ ' +
                (choices.length - i) +
                ' · ' +
                heroes[roll.actor].name +
                ' · ' +
                rolls.checks[roll.check] +
                ' · ' +
                total,
            ),
          )
          .join('');
        picker.value = String(choices.indexOf(item));
        picker.onchange = () => {
          preferred = choices[Number(picker.value)];
          suggest();
          shared.querySelector('select')?.focus();
        };
        shared.querySelector('div').append(picker);
      }
      shared.querySelector('button').onclick = () => {
        if (!eligible(item)) return suggest();
        if (chosen) restoreDraft(false);
        else {
          draft = {
            actor: form.elements.actor.value,
            check: form.elements.check.value,
            dc: form.elements.dc?.value,
            reported: reported.checked,
            mode: entryMode.value,
            value: total.value,
          };
          chosen = item;
          entryMode.value = 'total';
          total.value = String(chosen.total);
          form.elements.actor.value = roll.actor;
          form.elements.check.value = manual ? roll.check : String(checkIndex(page, item));
          reported.checked = true;
          form.elements.audience.value = 'self';
        }
        preview();
        suggest();
        (chosen ? submit : reported.checked ? total : form.elements.actor).focus();
      };
    }
    function preview(event) {
      if ([form.elements.actor, form.elements.check, reported, entryMode].includes(event?.target)) {
        total.value = '';
        chosen = null;
        suggest();
      }
      total.readOnly = Boolean(chosen);
      if (
        event?.target &&
        [form.elements.actor, form.elements.check, reported, form.elements.dc].includes(
          event.target,
        )
      ) {
        form.elements.audience.value = 'self';
        form.querySelector('[data-roll-error]')?.remove();
      }
      const { actor, dc, modifier } = selection();
      const valid = Number.isInteger(modifier);
      submit.disabled = !valid;
      form.querySelector('[data-threshold]').textContent = valid ? threshold(modifier, dc) : '';
      form.querySelector('fieldset').hidden = reported.checked;
      total.closest('fieldset').hidden = !reported.checked;
      total.disabled = !reported.checked || !valid;
      if (reported.checked) {
        if (submit.textContent !== 'Сверить со Сл') submit.textContent = 'Сверить со Сл';
        const face = entryMode.value === 'face';
        total.setAttribute('aria-label', face ? 'Грань d20' : 'Итог с бонусом');
        if (valid) {
          total.min = 1 + (face ? 0 : modifier);
          total.max = 20 + (face ? 0 : modifier);
        }
        const invalid = valid && !total.validity.valid;
        const badEntry = invalid && (total.value !== '' || total.validity.badInput);
        submit.disabled = !valid || invalid;
        total.setAttribute('aria-invalid', String(badEntry));
        const help = form.querySelector('#total-range');
        if (!valid) help.textContent = 'Сначала выберите проверку';
        else if (badEntry) help.textContent = `Введите целое число от ${total.min} до ${total.max}`;
        else if (invalid) help.textContent = `От ${total.min} до ${total.max} · Только мастеру`;
        else {
          const raw = total.valueAsNumber - (face ? 0 : modifier);
          help.textContent = `${raw} ${signed(modifier)} = ${raw + modifier} · Только мастеру`;
        }
      } else if (submit.innerHTML !== normal) submit.innerHTML = normal;
      form.querySelector('output').textContent = Number.isInteger(modifier)
        ? `${heroes[actor].name} · d20 ${signed(modifier)} · Сл ${dc}`
        : 'Выберите проверку, чтобы рассчитать бонус';
    }
    const revise = () => {
      if (form.isConnected) {
        suggest();
        preview();
      }
    };
    window.addEventListener('inventory-change', revise);
    dialog.addEventListener('close', () => window.removeEventListener('inventory-change', revise), {
      once: true,
    });
    form.addEventListener('shared-check', suggest);
    form.onchange = preview;
    total.oninput = preview;
    form.onsubmit = (event) => {
      event.preventDefault();
      const choice = selection();
      const { actor, key, dc, modifier } = choice;
      if (!Number.isInteger(modifier)) return;
      if (reported.checked) {
        if (
          chosen &&
          (!eligible(chosen) ||
            chosen.roll.actor !== actor ||
            chosen.roll.check !== key ||
            entryMode.value !== 'total' ||
            chosen.total !== total.valueAsNumber)
        ) {
          restoreDraft(true);
          suggest();
          return;
        }
        if (!total.reportValidity()) return;
        const value = total.valueAsNumber + (entryMode.value === 'face' ? modifier : 0);
        const origin = chosen ? 'С ТВ' : 'Вручную';
        remember(page, choice, value, origin);
        window.RollRecords.record(
          { actor, modifier, faces: [value - modifier] },
          {
            name: heroes[actor].name,
            title: rolls.checks[key],
            formula: 'd20 ' + signed(modifier),
            total: value,
            route: origin,
            verdict: verdictFor(value, dc),
          },
        );
        if (chosen) remove(chosen);
        dialog.close();
        return;
      }
      const roll = rolls.prepare(form, actor, 20, 1, modifier, key);
      if (rolls.submit(dialog, roll, publish, dc))
        remember(page, choice, roll.faces[0] + modifier, 'Из книги');
    };
    preview();
    suggest();
    if (preferred && available(page).includes(preferred)) shared.querySelector('button').click();
  }
  window.TableSceneChecks = {
    verdictFor,
    margin,
    open,
    render,
    hint,
    capture,
    log,
    history,
    available,
    forget,
    last: (page) => recent.get(page.key),
  };
})();
