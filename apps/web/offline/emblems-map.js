// A data attribute, not the visible wording, identifies an action. Masks follow
// the text colour without adding nodes to controls rebuilt by synchronization.
(() => {
  const symbols = window.TableSymbols;
  const actions = {
    ordinary: 'blade',
    minor: 'bonus',
    react: 'reaction',
    attack: 'blade',
    grab: 'fist',
    push: 'shove',
    trip: 'fall',
    breakFree: 'unbind',
    dodge: 'dodge',
    help: 'help',
    ready: 'ready',
    release: 'reaction',
    opportunity: 'swords',
    disengage: 'retreat',
    slip: 'retreat',
    dash: 'dash',
    cunningDash: 'dash',
    wind: 'heart',
    surge: 'bonus',
    cunning: 'dodge',
    evade: 'dodge',
    channel: 'sun',
    area: 'area',
    word: 'heal',
    sense: 'focus',
    spellMain: 'wand',
    spellBonus: 'wand',
    heal: 'heal',
    detect: 'focus',
  };
  const effects = {
    ward: 'ward',
    frail: 'frail',
    aim: 'aim',
    haze: 'haze',
    power: 'power',
    guard: 'guard',
    hex: 'hex',
    slow: 'slow',
    root: 'root',
    note: 'clock',
    damage: 'damage',
    heal: 'heal',
    save: 'save',
  };
  const conditions = {
    'Без сознания': 'sleep',
    Испуг: 'fear',
    Невидимость: 'vanish',
    Недееспособность: 'stop',
    Обездвиженность: 'bound',
    Оглушение: 'daze',
    Окаменение: 'stone',
    Ослепление: 'blind',
    Отравление: 'poison',
    Очарование: 'heart',
    Паралич: 'freeze',
    'Сбит с ног': 'fall',
    Схвачен: 'fist',
    Замедление: 'slow',
    Глухота: 'deaf',
  };
  Object.assign(symbols, { actions, effects, conditions });
  const groups = new Map();
  function put(icon, selector) {
    if (!groups.has(icon)) groups.set(icon, []);
    groups.get(icon).push(selector);
  }
  const match = (key, values, after = '') => {
    for (const [k, icon] of Object.entries(values))
      put(icon, '[data-' + key + '="' + k + '"]' + after);
  };
  match(
    'act-kind',
    { main: 'blade', bonus: 'bonus', reaction: 'reaction', surge: 'bonus' },
    ' strong',
  );
  match('emblem-action', { ...actions, other: 'spark' });
  match('tactic', { ...actions, fire: 'reaction', drop: 'close', dex: 'save', back: 'back' });
  match('tactic-card', actions, ' b');
  match('grip', {
    menu: 'fist',
    grab: 'fist',
    push: 'shove',
    trip: 'fall',
    rise: 'rise',
    letGo: 'unbind',
    athletics: 'power',
    acrobatics: 'dodge',
    back: 'back',
  });
  match('impact', effects, ' > b');
  match('pulse-result', { damage: 'damage', heal: 'heal', save: 'save' }, ' > strong');
  match('add-state', conditions);
  match('life-tab', { states: 'status', hp: 'heart', log: 'list' });
  match('rest', { short: 'tent', long: 'moon' });
  match('market-tab', { buy: 'bag', sell: 'coins', manage: 'tool' });
  match('gear-tab', { on: 'armor', off: 'bag', log: 'list' });
  match('craft-tab', { gather: 'bag', make: 'power', upgrade: 'rise' });
  const labels = {
    wand: '.spells summary strong',
    focus: '[data-spell-focus] strong:not(:empty)',
    ready: '[data-charm-clock]',
    bound: '.battle-grip:not([data-charm-clock])',
    loop: '.pulse-title',
    clock: '.pulse-older summary,[data-power-history] summary,[data-act-phase]:not(:empty)',
    heart: '.life-who > strong,.hp-stat > .fine',
    blade: '#weapons > summary',
    growth: '[data-open-growth] > strong',
    spark: '.ef-item > b,.ef-sheet > span > b',
    area: '.area-bar strong,[data-area-open] > b',
    damage: '.life-types label:has(input[value="-1"])',
    heal: '.life-types label:has(input[value="1"])',
    ward: '.life-types label:has(input[value="temp"])',
    quill: '.life-types label:has(input[value="set"])',
  };
  for (const [icon, selectors] of Object.entries(labels)) put(icon, selectors);
  // Existing artwork, compact counter buttons, field squares and arrow-only
  // controls keep their own marks. Long tool names retain their readable text.
  const buttons = {
    blade: 'strike-open strike-local strike-seat strike-feed attack open-weapons weapon',
    swords: 'fight live-battle road-fight',
    damage: 'damage strike-apply',
    dice: 'hit dice sheet-dice road-roll road-test strike-roll fight-dice desk-dice rehearse-roll',
    save: 'check check-ready public-check prepare-check',
    aim: 'strike-invite strike-review sight-place',
    retreat: 'reach-pass',
    steps: 'move walk-seat walk-feed confirm-move reach-resume my-path',
    range: 'sight-open',
    focus: 'sight-peek sight-follow',
    wand: 'area-cast charm-apply',

    burn: 'area-fire',
    spark: 'spell-effect charm-add powers fight-powers phone-powers effect-preset',
    bound: 'spell-link',
    unbind: 'end-effect spell-end charm-remove charm-end remove-state',
    heart: 'change-health vitals confirm-rest',
    ward: 'life-temp',
    status: 'life-flags show-states',
    guard: 'charm-keep',
    ready: 'edit-timer',
    check:
      'tactic-confirm charm-accept complete got-it arrived loot-give cal-accept confirm-plan growth-confirm',
    stop: 'reach-stop road-end',
    close:
      'cancel-move cancel-suggest walk-reject area-cancel charm-cancel strike-cancel strike-withdraw loot-cancel camp-cancel',
    back: 'area-back charm-back lan-back back-desk return craft-return',
    replay:
      'act-undo tactic-undo area-reset undo-hp undo-last undo-health life-undo rewind gear-recheck craft-recheck strike-again sight-undo previous-turn life-renew',
    loop: 'rejoin retry retry-health sync-heroes restart sight-switch loot-sync road-sync wx-reload q-sync',
    arrow: 'turn continue begin start follow',
    chevron: 'skip',
    lock: 'private-battle conceal alone',
    monitor: 'project offer-tv tv-window charm-tv chart-tv road-screen screen',
    phone: 'devices player to-sheet',
    link: 'sharing share-chart copy-link',
    archive: 'backup copies save-battle save-here',
    export: 'export chart-file',
    restore: 'restore chart-upload',
    sound: 'listen sound',
    book: 'read book-chart open-journal q-journal',
    quill:
      'journal edit-note note d-save i-save c-save q-save save-plan path-save cal-save market-save craft-save wx-save',
    list: 'history results edit-queue loot-history road-history road-log market-log craft-log gear-all',
    copy: 'd-copy i-copy c-copy q-copy wx-copy',
    bin: 'discard remove-task d-remove i-remove c-remove q-remove market-remove craft-remove cal-remove',
    people: 'party open-contacts contact-quick meet reader-council partner',
    split: 'open-decisions proposal',
    search: 'open-clues clue-quick scene-clues discover found',
    flag: 'open-quests q-quick q-new q-wish',
    compass: 'travel visit focus-party show-routes',
    map: 'open-chart live-map',
    pin: 'locate visit-match stop',
    calendar: 'open-calendar book-time cal-day',
    clock: 'cal-hour q-clock',
    moon: 'q-night',
    weather: 'wx-open wx-edit wx-travel',
    tent: 'camp-open camp-publish camp-apply',
    hazard: 'road-new road-reveal road-draw',
    road: 'road-act road-choose road-publish',
    loot: 'loot-open loot-new loot-award loot-draw loot-ask loot-publish loot-wish',
    bag: 'bag kit market-stock',
    swap: 'send-item camp-transfer market-confirm market-other',
    coins: 'coins-link market-appraise market-value market-ask',
    shop: 'market-open market-quick market-new market-edit',
    power: 'craft-open craft-quick craft-confirm',
    bookmark: 'craft-plan craft-detail',
    armor: 'gear-open hero-gear fight-gear gear-confirm gear-stats',
    tool: 'gear-repair gear-craft',
    growth: 'growth-action',
  };
  for (const [icon, names] of Object.entries(buttons))
    for (const key of names.split(' ')) put(icon, 'button[data-' + key + ']');
  put('spark', '[data-charm-title]');
  const css = document.createElement('style');
  const rules = [];
  for (const [icon, selectors] of groups) {
    const svg = symbols.icon(icon).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    const url = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    rules.push(
      ':where(' +
        selectors.join(',') +
        '):not(:has(svg))::before{--emblem:' +
        url +
        ';content:"";display:inline-block;vertical-align:-.2em;width:1.14em;height:1.14em;flex:none;margin-inline-end:.35em;background-color:currentColor;-webkit-mask:var(--emblem) center/contain no-repeat;mask:var(--emblem) center/contain no-repeat;pointer-events:none}',
    );
  }
  css.textContent = rules.join('\n');
  document.head.append(css);
})();
