# Portfolio rebalance

Given the stocks a portfolio holds and its target allocation, `rebalance()` returns which stocks to sell and which to buy.

```ts
const portfolio = new Portfolio(
  [{ stock: META, shares: 8 }, { stock: AAPL, shares: 4 }], // META at $100, AAPL at $50
  [{ stock: META, weight: 0.4 }, { stock: AAPL, weight: 0.6 }],
);

portfolio.rebalance();
// SELL 4 META ($400), BUY 8 AAPL ($400)
```

## How it works

1. Merge held and allocated stocks by symbol, reading each price once.
2. Add up the total value of the portfolio.
3. For each stock: `difference = total * weight / price - shares`. Positive means buy, negative means sell.

It runs in linear time, plus sorting the orders so that sells come first.

## Decisions and assumptions

- **Fractional shares are allowed.** With whole shares the exact target is usually unreachable, and the leftover cash would need its own rule.
- **A held stock missing from the allocation is fully sold**, since its target is 0%.
- **The allocation must add up to 100%.** Failing early is safer than guessing what to do with the difference.
- **Orders under $0.01 are ignored** because they are floating point noise.
- **Fees, taxes and uninvested cash are out of scope.**
- **`number` is used for money to keep the exercise simple.** In production I would use a decimal type.

## Run

```sh
npm install
npm test
npm run typecheck
```

## Use of LLMs

This solution was built with help from Claude. Conversation: https://claude.ai/share/fbffba8b-01e1-423b-a2b0-e96288526163

The first commit has an earlier version, also written with Claude in another chat. That chat covers other personal topics, so [AI_CONVERSATION.md](AI_CONVERSATION.md) has only the part about this exercise.
