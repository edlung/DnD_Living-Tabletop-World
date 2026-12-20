// Table time advances only by an explicit action in this book. The player
// projection is built separately before sending the adventure on either link.
(() => {
  const r = window.QuestRules,
    book = window.BookInventory;
  const drafts = window.QuestForm.drafts('bookQuests');
  const timeDrafts = window.CalendarForm.drafts('bookCalendar');
  function read() {
    const d = book.state();
    return d ? (d.adventure ?? r.fresh()) : null;
  }
  const calendar = (task) => window.QuestBook.open({ clock: true, task });
  async function send(c) {
    const error = await book.commit(r.heroes[0], c);
    if (!error) window.TableLAN?.refresh();
    return error;
  }
  window.WeatherPanel.connect('bookWeather', () => ({
    by: 'dm',
    manage: true,
    read,
    send,
    ready: () => !!read(),
  }));
  function mount(area, seed, schedule = false) {
    const view = schedule ? window.CalendarView : window.QuestView;
    view.mount(
      area,
      {
        by: 'dm',
        manage: true,
        drafts: schedule ? timeDrafts : drafts,
        read,
        calendar,
        quests: (s) => window.QuestBook.open(s),
        ready: () => true,
        unavailable: 'Не удалось прочитать расписание и журнал команды. Проверьте копию книги.',
        explain: 'Видят мастер и подключённые игроки. Отметки не меняют сюжет и не выдают награды.',
        send,
      },
      seed,
    );
  }
  function summary() {
    const b = document.querySelector('[data-q-quick]'),
      clock = document.querySelector('[data-book-time]');
    if (!b && !clock) return;
    const data = read();
    if (clock) window.CalendarTime.update(clock, data);
    if (!b) return;
    b.hidden = !data?.seq && !drafts.size;
    if (!b.hidden)
      b.textContent = drafts.size ? 'К черновику команды' : window.QuestView.describe(data);
  }
  window.addEventListener('inventory-change', summary);
  window.QuestBook = { mount, drafts, timeDrafts, calendar, summary };
})();
