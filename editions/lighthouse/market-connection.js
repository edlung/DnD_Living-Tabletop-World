window.MarketConnection = window.BagConnection.create({
  prop: 'market',
  key: 'sheetMarket',
  version: 21,
  label: 'Купцы и торговля',
  r: window.MarketRules,
  valid: (d) => window.MarketRules.valid(d) && !d.asks.length,
  describe: (d) => window.MarketView.describe(d),
  mutates: (c) => c.op === 'buy' || c.op === 'sell',
  wallet: true,
  rollback: 'marketRollback',
});
