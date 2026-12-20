window.DecisionSheet = window.NotebookSheet.create({
  prop: 'decisions',
  key: 'sheetDecisions',
  version: 15,
  title: 'Решения и последствия',
  r: window.DecisionRules,
  view: window.DecisionView,
  drafts: window.DecisionForm.drafts,
  explain: 'Предлагайте записи всей команде. Принятые решения и последствия подтверждает мастер.',
  summary: (d) => (d.rows.length ? window.DecisionView.describe(d) : ''),
});
