window.ContactSheet = window.NotebookSheet.create({
  prop: 'contacts',
  key: 'sheetContacts',
  version: 13,
  title: 'Знакомые и обещания',
  r: window.ContactRules,
  view: window.ContactView,
  drafts: window.ContactForm.drafts,
  explain: 'Мастер знакомит команду с персонажами. Встречи и обещания видят все игроки.',
  summary: (d) =>
    d.people.length
      ? 'Знакомых · ' + d.people.length + ' · В силе · ' + window.ContactRules.pending(d).length
      : '',
});
