// Replays the ledger. Used by both the page and the rule checker.
export function replay(L) {
  let cash = L.stake;
  const held = {}, errors = [], fills = [], series = [];
  const trades = L.trades.filter(t => t.price != null && t.date).sort((a, b) => a.date.localeCompare(b.date));
  const closes = [...L.closes].sort((a, b) => a.date.localeCompare(b.date));
  const open = closes.find(c => c.benchmarkOpen)?.benchmarkOpen;
  if (closes.length && !open) errors.push('First close needs benchmarkOpen');
  const benchShares = open ? L.stake / (1 + L.costRate) / open : 0;
  let last = {}, i = 0;
  const worth = () => cash + Object.entries(held).reduce((s, [t, h]) => s + h.shares * (last[t] ?? h.cost / h.shares), 0);
  const apply = t => {
    if (!(t.price > 0)) return errors.push(`${t.ticker}: bad price`);
    last[t.ticker] = t.price;
    if (t.side === 'buy') {
      if (!(t.amount > 0)) return errors.push(`${t.ticker}: bad amount`);
      const total = worth(), h = held[t.ticker] ??= { shares: 0, cost: 0 };
      h.shares += t.amount / t.price; h.cost += t.amount;
      cash -= t.amount * (1 + L.costRate);
      if (cash < -0.005) errors.push(`${t.date} ${t.ticker}: spends more cash than available`);
      if (h.shares * t.price > total * 0.3 + 0.01) errors.push(`${t.date} ${t.ticker}: over 30%`);
      if (Object.keys(held).length > 5) errors.push(`${t.date}: more than 5 positions`);
      fills.push({ ...t, value: t.amount });
    } else if (t.side === 'sell') {
      const h = held[t.ticker], n = t.shares === 'all' ? h?.shares : t.shares;
      if (!h || !(n > 0) || n > h.shares + 1e-8) return errors.push(`${t.date} ${t.ticker}: sells shares not held`);
      const basis = h.cost * n / h.shares, value = n * t.price;
      cash += value * (1 - L.costRate);
      h.shares -= n; h.cost -= basis;
      if (h.shares < 1e-8) delete held[t.ticker];
      fills.push({ ...t, value, gain: value * (1 - L.costRate) - basis * (1 + L.costRate) });
    } else errors.push(`${t.ticker}: side must be buy or sell`);
  };
  for (const c of closes) {
    while (i < trades.length && trades[i].date <= c.date) apply(trades[i++]);
    for (const t of [L.benchmark, ...Object.keys(held)])
      if (!(c.prices?.[t] > 0)) errors.push(`${c.date}: no price for ${t}`);
    last = { ...last, ...c.prices };
    series.push({ date: c.date, claude: worth(), index: benchShares * c.prices[L.benchmark] });
  }
  while (i < trades.length) apply(trades[i++]);
  const positions = Object.entries(held).map(([ticker, h]) => ({ ticker, ...h, value: h.shares * last[ticker] }));
  return { cash, positions, fills, series, errors, pending: L.trades.filter(t => t.price == null) };
}
