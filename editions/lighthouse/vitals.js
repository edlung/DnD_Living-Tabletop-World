// The sheet and book share the preview. Each owner chooses its own data and commit.
(() => {
  const { esc, icon, panel } = window.AtTable;
  const clamp = (value, max) => Math.max(0, Math.min(max, value));

  function overlay(body, title = 'Урон и лечение') {
    const dialog = document.createElement('dialog');
    dialog.className = 'encounter-adjust';
    dialog.setAttribute('aria-labelledby', 'adjust-title');
    dialog.innerHTML = `<header class="panel-head"><h2 id="adjust-title">${esc(title)}</h2>
      <button class="icon-button" aria-label="Отмена" data-cancel-health>${icon('close')}</button></header>
      <div class="panel-body">${body}<p class="panel-feedback" role="status"></p></div>`;
    document.body.append(dialog);
    dialog.querySelector('[data-cancel-health]').onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.showModal();
    return dialog;
  }
  function adjust({ person, snapshot, commit, nested = false }) {
    let start = snapshot();
    const body = `<form class="adjust-hp">
      <strong>${esc(person.name)}${nested ? '<small>Только мастеру</small>' : ''}</strong>
      <fieldset class="audience"><legend>Изменение здоровья</legend>
        <label><input type="radio" name="direction" value="-1" ${start.before > 0 ? 'checked' : ''}> Урон</label>
        <label><input type="radio" name="direction" value="1" ${start.before === 0 ? 'checked' : ''}> Лечение</label>
      </fieldset>
      <label class="mod-label">Сколько<input type="number" name="amount" step="1" min="1" value="1" required inputmode="numeric" aria-describedby="hp-preview"></label>
      <output id="hp-preview" aria-live="polite"></output>
      <button type="submit" class="solid">Применить</button>
    </form>`;
    const dialog = nested ? overlay(body) : panel('Урон и лечение', body);
    const form = dialog.querySelector('form');
    const { direction, amount } = form.elements;
    const output = form.querySelector('output');
    const submit = form.querySelector('button');
    let busy = false;
    function preview() {
      const n = amount.valueAsNumber;
      const valid = amount.validity.valid && Number.isSafeInteger(n) && n > 0;
      const after = clamp(start.before + Number(direction.value) * n, person.hp);
      submit.disabled = busy || !valid || after === start.before;
      output.textContent = valid
        ? `Здоровье · ${start.before} → ${after} из ${person.hp}`
        : 'Введите целое положительное число';
      return after;
    }
    form.oninput = preview;
    form.onsubmit = async (event) => {
      event.preventDefault();
      const after = preview();
      if (submit.disabled) return;
      busy = true;
      submit.disabled = true;
      const applied = await commit(start, after);
      if (!dialog.open || !form.isConnected) return;
      if (applied) return dialog.close();
      busy = false;
      start = snapshot();
      preview();
      dialog.querySelector('.panel-feedback').textContent =
        'Проверьте актуальное здоровье и повторите изменение.';
    };
    preview();
    amount.focus();
    amount.select();
  }
  window.TableVitals = { adjust, clamp, overlay };
})();
