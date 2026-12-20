// The sheet has no access to the DM's proposal. These cues also work before
// chapter IX. Only an explicit action inserts the line into a local draft.
(() => {
  const prompts = {
    finn: {
      support: 'Я возьмусь за пробу. Пусть кто-то другой покажет, как повторить её без меня.',
      amend: 'А если рядом не окажется мастера? Давайте оставим способ всё починить на месте.',
      pass: 'Хочу услышать того, кому потом придётся за этим ухаживать.',
    },
    tess: {
      support: 'Я отмечу наш путь. Кто проверит, что по нему можно вернуться?',
      amend: 'На карте нет тех, кто здесь живёт. Спросим у них, прежде чем выбирать дорогу?',
      pass: 'Сначала послушаю того, кто уже проделал этот путь.',
    },
    asya: {
      support: 'Я встречу тех, кто придёт первым. Кого нужно предупредить заранее?',
      amend: 'Кому станет труднее, если мы так решим? Предлагаю сначала помочь им.',
      pass: 'Передам слово тому, кого ещё не успели выслушать.',
    },
  };
  function mount(host, id, note) {
    const { tell } = window.AtTable;
    host.innerHTML = `<summary>Моё слово</summary>
   <p>Когда команда спорит, выберите начало реплики. Измените её своими словами или передайте ход. Мастер услышит только то, что вы скажете вслух.</p>
   <div class="ledger-tools"><button class="subtle" data-say="support">Поддержу</button>
    <button class="subtle" data-say="amend">Предложу поправку</button>
    <button class="subtle" data-say="pass">Передам слово</button></div>
   <p role="status" data-line></p><button class="paper-action" data-add-line hidden>В черновик заметок</button>`;
    const add = host.querySelector('[data-add-line]');
    const line = host.querySelector('[data-line]');
    host.querySelectorAll('[data-say]').forEach(
      (b) =>
        (b.onclick = () => {
          line.textContent = window.LighthouseHeroes[id].name + ' · ' + prompts[id][b.dataset.say];
          add.hidden = false;
        }),
    );
    add.onclick = () => {
      const value = note.value + (note.value ? '\n' : '') + line.textContent;
      if (value.length > note.maxLength)
        return tell('В заметках мало места. Запишите реплику короче.');
      note.value = value;
      note.dispatchEvent(new Event('input', { bubbles: true }));
      add.hidden = true;
      note.focus();
      note.setSelectionRange(value.length, value.length);
    };
  }
  window.TableSpeech = { mount };
})();
