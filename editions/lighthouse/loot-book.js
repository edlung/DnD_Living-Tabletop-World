// Suggestions for the DM's private editor. Never derive a public label
// from the current page, an enemy, the encounter guide or the combat log.
(() => {
  const chests = [
    ['Медная подзорная труба', 'Фитиль', 2, 12, 50],
    ['Связка портовых ключей', 'Свеча', 3, 8, 75],
    ['Морской компас', 'Сухой паёк', 3, 15, 100],
    ['Костяной свисток', 'Масло для фонаря', 2, 18, 75],
    ['Шёлковая сеть', 'Перевязочный набор', 3, 20, 100],
    ['Серебряная брошь', 'Сигнальный огонь', 2, 32, 150],
  ];
  function draw() {
    const die = window.RoadBook.die(6);
    const [name, supply, count, coins, xp] = chests[die - 1];
    return {
      die,
      coins,
      xp,
      items: [
        { name, count: 1, kind: 'item' },
        { name: supply, count, kind: 'supply' },
      ],
    };
  }
  function connect() {
    const book = window.BookInventory;
    return {
      manage: true,
      ledger: book.state,
      ready: () => true,
      read: () => {
        const state = book.state();
        return state ? (state.adventure ?? window.QuestRules.fresh()) : null;
      },
      send: async (c) => {
        const error = await book.commit('finn', c);
        if (!error) window.TableLAN?.refresh();
        return error;
      },
    };
  }
  window.LootBook = { connect, draw };
})();
