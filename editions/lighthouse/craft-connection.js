window.CraftConnection = window.BagConnection.create({
  prop: 'craft',
  key: 'sheetCraft',
  version: 22,
  label: 'Сбор ресурсов и мастерская',
  r: window.CraftRules,
  valid: window.CraftRules.valid,
  describe: (d) => window.CraftView.describe(d),
  mutates: (c) => c.op === 'use',
  rollback: 'craftRollback',
});
