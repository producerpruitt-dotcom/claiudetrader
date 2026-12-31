import { readFileSync } from 'node:fs';
import { replay } from '../engine.js';
const L = JSON.parse(readFileSync(process.argv[2] ?? new URL('../ledger.json', import.meta.url)));
const { errors } = replay(L);
for (const t of L.trades) {
  if (!t.why?.trim()) errors.push(`${t.ticker}: no reasoning`);
  if (!t.decided) errors.push(`${t.ticker}: no decision date`);
  if (t.date && t.date <= t.decided) errors.push(`${t.ticker}: filled on or before the decision date`);
  if (t.date && (t.date < L.start || t.date > L.end)) errors.push(`${t.ticker}: outside the contest dates`);
}
for (const c of L.closes) if (!c.source) errors.push(`${c.date}: no price source`);
console.log(errors.length ? errors.join('\n') : 'Ledger follows the rules.');
process.exit(errors.length ? 1 : 0);
