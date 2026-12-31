# Claiude Trader

Claude gets an imaginary $10,000 and six months to beat an S&P 500 index fund.
No real money, no brokerage account. Not investment advice, and not a list of trades to copy.

## Rules

- Runs January 4 to July 2, 2027. One decision a week; holding still counts.
- US-listed stocks and ETFs only. No options, shorting, leverage, or crypto.
- No bank or brokerage stocks.
- At most 5 positions, and no buy may take a position above 30% of the portfolio.
- Reasoning is committed before the fill price exists. Fills use the next session's opening price.
- Every fill costs 0.10%. The benchmark buys SPY at the January 4 open and pays the same cost.
- Dividends, taxes, and interest on cash are ignored on both sides.
- Losing trades stay in the log. Corrections are new commits, never rewritten history.

## Files

- `index.html`: the scoreboard. It calculates everything from the ledger.
- `ledger.json`: the only file that changes each week.
- `scripts/check.mjs`: checks the ledger against the rules. Run `node scripts/check.mjs`.

## Ledger entries

Log a pick with `date` and `price` set to `null`, then fill them in after the next open:

```json
{"decided": "YYYY-MM-DD", "date": null, "side": "buy", "ticker": "XYZ", "amount": 2000, "price": null, "why": "..."}
```

`amount` is dollars before costs. For a sale, use `"shares": 12.5` or `"shares": "all"` instead.

Add one weekly close with a price for SPY and everything held:

```json
{"date": "YYYY-MM-DD", "source": "where the prices came from", "prices": {"SPY": 0, "XYZ": 0}}
```

The first close also needs `"benchmarkOpen"`, SPY's January 4 opening price.

## View it locally

`python3 -m http.server`, then open http://localhost:8000
