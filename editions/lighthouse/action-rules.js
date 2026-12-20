// The portable relay can validate a request, but only the book knows the turn.
(() => {
  const keys = {
    ordinary: ['main', 'Действие вручную'],
    minor: ['bonus', 'Бонусное вручную'],
    react: ['reaction', 'Реакция вручную'],
    attack: ['main', 'Атака'],
    grab: ['main', 'Захват'],
    push: ['main', 'Толчок'],
    trip: ['main', 'Сбить с ног'],
    breakFree: ['main', 'Освобождение'],
    dodge: ['main', 'Уклонение'],
    help: ['main', 'Помощь'],
    ready: ['main', 'Подготовка'],
    release: ['reaction', 'Подготовленное действие'],
    opportunity: ['reaction', 'Провоцированная атака'],
    disengage: ['main', 'Отход'],
    slip: ['bonus', 'Хитрое действие · Отход'],
    dash: ['main', 'Рывок'],
    cunningDash: ['bonus', 'Хитрое действие · Рывок'],
    wind: ['bonus', 'Второе дыхание'],
    surge: ['surge', 'Всплеск действий'],
    cunning: ['bonus', 'Хитрое действие'],
    evade: ['reaction', 'Увертливость'],
    channel: ['main', 'Божественный канал'],
    area: ['main', 'Заклинание по области'],
    word: ['bonus', 'Лечащее слово'],
    sense: ['main', 'Обнаружение магии'],
    spellMain: ['main', 'Другое заклинание'],
    spellBonus: ['bonus', 'Другое заклинание'],
    heal: ['bonus', 'Лечащее слово'],
    detect: ['main', 'Обнаружение магии'],
  };
  const names = {
    main: 'Действие',
    bonus: 'Бонусное действие',
    reaction: 'Реакция',
    surge: 'Дополнительное действие',
  };
  const manual = ['ordinary', 'minor', 'react'];
  const powers = {
    finn: ['wind', 'surge'],
    tess: [null, 'cunning', null, 'evade'],
    asya: ['channel'],
  };
  const limit = {
    wind: 'finn',
    surge: 'finn',
    cunning: 'tess',
    cunningDash: 'tess',
    slip: 'tess',
    evade: 'tess',
    channel: 'asya',
    area: 'asya',
    word: 'asya',
    sense: 'asya',
    spellMain: 'asya',
    spellBonus: 'asya',
    heal: 'asya',
    detect: 'asya',
  };
  const slot = (k) => keys[k][0],
    title = (k) => keys[k][1];
  const power = (id, index, spell, rank) => {
    if (!globalThis.PowerRules.builtin(id, index, rank)) return null;
    if (globalThis.PowerRules.spellSlot(id, index, rank))
      return spell === 'Лечащее слово'
        ? 'word'
        : spell === 'Обнаружение магии'
          ? 'sense'
          : 'spellMain';
    return powers[id]?.[index] ?? null;
  };
  const blocked = ['без сознания', 'паралич', 'оглушение', 'недееспособность', 'окаменение'];
  function budget(spent, id, rank, active, life) {
    const cause = life?.states?.find((s) => blocked.includes(s.toLowerCase()));
    const reason = life?.hp === 0 ? 'Нет здоровья' : cause ? 'Состояние · ' + cause : '';
    const count = (kind) => spent.filter((k) => slot(k) === kind).length;
    const surge = spent.includes('surge'),
      limit = 1 + Number(surge);
    const attacks = spent.filter(
      (k) => k === 'attack' || globalThis.GripRules.attacks.includes(k),
    ).length;
    const extra = id === 'finn' && rank === 5 && attacks % 2 === 1;
    const main =
      limit - count('main') + (id === 'finn' && rank === 5 ? Math.floor(attacks / 2) : 0);
    const bonus = 1 - count('bonus');
    const reaction = 1 - count('reaction');
    const now = active && !reason;
    const safe = spent.includes('slip') || spent.includes('disengage');
    return {
      active,
      reason,
      limit,
      main: reason ? 0 : main,
      bonus: reason ? 0 : bonus,
      reaction: reason ? 0 : reaction,
      extra,
      surge,
      spent,
      safe,
      escapeKey:
        !now || safe ? null : id === 'tess' && bonus > 0 ? 'slip' : main > 0 ? 'disengage' : null,
      canAttack: !!(now && (main > 0 || extra)),
      dash: !now ? null : id === 'tess' && bonus > 0 ? 'cunningDash' : main > 0 ? 'dash' : null,
    };
  }
  function available(b, k) {
    if (!b || b.reason) return false;
    if (slot(k) === 'reaction') return b.reaction > 0;
    if (!b.active) return false;
    if (globalThis.SpellRules.usesSlot(k) && globalThis.SpellRules.used(b)) return false;
    if (k === 'attack' || globalThis.GripRules.attacks.includes(k)) return b.canAttack;
    if (k === 'surge') return !b.surge;
    return b[slot(k)] > 0;
  }
  function command(c) {
    if (!c || c.type !== 'act' || typeof c.token !== 'string' || !/^[0-9a-f]{32}$/.test(c.token))
      return false;
    const shape = (k) => globalThis.StrikeRules.shape(c, 'type', 'token', 'op', k);
    if (c.op === 'tactic') return shape('choice') && globalThis.TacticRules.command(c.choice);
    if (c.op === 'power')
      return (
        shape('change') &&
        globalThis.PowerRules.command(c.change) &&
        ['use', 'undo'].includes(c.change.op)
      );
    return shape('key') && manual.includes(c.key) && ['spend', 'undo'].includes(c.op);
  }
  const errors = {
    ...globalThis.SpellRules.errors,
    ...globalThis.AreaRules.errors,
    ...globalThis.CharmRules.errors,
    tacticBlocked: 'Условия изменились. Проверьте приём, цель и доступные действия.',
    gripBlocked: 'Положение или состояние изменилось. Проверьте приём и цель.',
    tacticBusy: 'Сначала завершите атаку или движение.',
    actSpent: 'Уже потрачено или недоступно в этот ход. Сверьте действия.',
    actStale: 'Ход или расход изменился. Сверьте действия и повторите.',
    actLinked: 'Сначала отмените связанный расход или исправьте его у мастера.',
    actSave: 'Книга не сохранила расход. Проверьте записи и повторите.',
  };
  globalThis.ActionRules = {
    keys,
    manual,
    names,
    limit,
    power,
    budget,
    available,
    command,
    errors,
    title,
    slot,
  };
})();
