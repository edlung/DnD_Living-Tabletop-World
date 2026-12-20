window.ClueSheet = window.NotebookSheet.create({
  prop: 'clues',
  key: 'sheetClues',
  version: 14,
  title: 'Улики и тайны',
  r: window.ClueRules,
  view: window.ClueView,
  drafts: window.ClueForm.drafts,
  explain: 'Команда видит ваши наблюдения и версии. Улики и разгадки подтверждает мастер.',
  summary: (d) => (d.rows.length ? window.ClueView.describe(d) : ''),
});
