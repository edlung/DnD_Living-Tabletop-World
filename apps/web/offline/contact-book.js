// Only this module can offer a member of the book's cast, a portrait or a
// private annotation. Merely opening the page never publishes a character.
(() => {
  const r = window.ContactRules,
    book = window.BookInventory,
    world = window.TableWorld;
  const { esc } = window.AtTable,
    { people } = window.Lighthouse;
  const drafts = window.ContactForm.drafts('bookContacts');
  function read() {
    const d = book.state();
    return d ? (d.contacts ?? r.fresh()) : null;
  }
  function privateNote(k) {
    const saved = world.current().contacts[k];
    return saved && { ...saved, title: world.bonds[saved.tone] };
  }
  const portrait = (k) =>
    world.cast.has(k)
      ? `<img class="contact-seal" alt="" src="art/portrait-${people[k].portrait}.webp">`
      : null;
  function mount(area, frame, key) {
    const place = frame.location;
    function picker(d) {
      const choices = [
        ...new Set([frame.person?.key, ...frame.chapter.people, ...world.cast]),
      ].filter((k) => world.cast.has(k));
      const options = choices.map((k) => {
        const known = d.people.some((p) => p.source === k);
        return `<option value="${esc(k)}">${esc(people[k].name)}${known ? ' · знакомы' : privateNote(k) ? ' · есть пометка' : ''}</option>`;
      });
      return `<select data-c-cast aria-label="Персонаж из книги">${options.join('')}</select><button class="solid" data-c-from>Из книги…</button>`;
    }
    window.ContactView.mount(
      area,
      {
        by: 'dm',
        manage: true,
        drafts,
        read,
        privateNote,
        portrait,
        picker,
        place,
        ready: () => true,
        seed: (k) => ({
          source: k,
          name: people[k].name,
          about: people[k].description,
          place: frame.chapter.people.includes(k) ? place : '',
        }),
        unavailable: 'Не удалось прочитать список знакомых. Проверьте копию книги.',
        explain:
          'Здесь только знакомые команды. Их видят подключённые игроки. Личные пометки остаются в разделе «Путь и команда».',
        async send(c) {
          const error = await book.commit(r.heroes[0], c);
          if (!error) window.TableLAN?.refresh();
          return error;
        },
      },
      world.cast.has(key) ? key : null,
    );
  }
  function label(k) {
    const d = read(),
      p = d?.people.find((v) => v.source === k);
    return p ? 'Встречи и обещания · в силе ' + r.pending(d, p.id).length : 'Представить команде…';
  }
  function quick(key) {
    const b = document.querySelector('[data-contact-quick]');
    if (!b) return;
    b.dataset.contactQuick = key ?? '';
    const d = read(),
      p = d?.people.find((v) => v.source === key);
    b.hidden = !p && !drafts.size;
    if (b.hidden) return;
    b.textContent = drafts.size ? 'Черновик · Знакомые' : p.name + ' · ' + label(key);
    b.onclick = () => window.ContactBook.open(key);
  }
  window.addEventListener('inventory-change', () => {
    const b = document.querySelector('[data-contact-quick]');
    if (b) quick(b.dataset.contactQuick);
    const portraitButton = document.querySelector('[data-meet]');
    if (portraitButton) portraitButton.textContent = label(portraitButton.dataset.meet);
  });
  window.ContactBook = { drafts, mount, label, quick };
})();
