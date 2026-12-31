# Portfolio rebalance

A simple `Portfolio` class with a collection of stocks and a target allocation. `rebalance()` returns which stocks to sell and which to buy to reach that allocation.

## Run

Requires Node.js 22.6 or later. No dependencies.

```bash
node --experimental-strip-types portfolio.ts
```

Example: $700 in META and $300 in AAPL, with a 40/60 target.

| action | symbol | shares | amount |
|--------|--------|--------|--------|
| SELL   | META   | 3      | 300    |
| BUY    | AAPL   | 6      | 300    |

## How it works

1. Add up the current value of every holding to get the portfolio total.
2. For each stock, compute `target value - current value`.
3. A positive difference is a buy, a negative one is a sell. Dividing by the current price gives the number of shares.

Holdings and targets are each read once, and a `Map` keyed by symbol joins them without nested loops.

## Decisions

- A holding that is not in the target allocation is sold completely.
- Weights must add up to 100%, otherwise the constructor throws.
- Fractional shares are allowed.
- Differences under one cent are ignored.
- Sells are listed before buys, so there is cash available to buy.

## Limitations

- Uses `number` for money. Production code should use a decimal library or integer cents.
- Fees, taxes and uninvested cash are not considered.

## Use of AI

The code and this README were written with the help of an LLM (Claude).
