class Stock {
  readonly symbol: string;
  private price: number;

  constructor(symbol: string, price: number) {
    this.symbol = symbol;
    this.price = price;
  }

  currentPrice(): number {
    return this.price;
  }
}

type Holding = { stock: Stock; shares: number };
type Target = { stock: Stock; weight: number }; // 0.4 = 40%
type Order = { action: "BUY" | "SELL"; symbol: string; shares: number; amount: number };

class Portfolio {
  private holdings: Holding[];
  private targets: Target[];

  constructor(holdings: Holding[], targets: Target[]) {
    const totalWeight = targets.reduce((sum, t) => sum + t.weight, 0);
    // Floats: 0.1 + 0.2 !== 0.3, so compare with a tolerance
    if (Math.abs(totalWeight - 1) > 1e-9) throw new Error("Allocation must add up to 100%");
    this.holdings = holdings;
    this.targets = targets;
  }

  rebalance(): Order[] {
    // Difference in money per stock: target value - current value
    const diffs = new Map<string, { stock: Stock; diff: number }>();
    const add = (stock: Stock, value: number) => {
      const entry = diffs.get(stock.symbol) ?? { stock, diff: 0 };
      entry.diff += value;
      diffs.set(stock.symbol, entry);
    };

    let total = 0;
    for (const { stock, shares } of this.holdings) {
      const value = shares * stock.currentPrice();
      total += value;
      add(stock, -value); // not in targets => stays negative => sold completely
    }
    for (const { stock, weight } of this.targets) add(stock, total * weight);

    const orders: Order[] = [];
    for (const { stock, diff } of diffs.values()) {
      if (Math.abs(diff) < 0.01) continue; // ignore differences under one cent
      const price = stock.currentPrice();
      if (price <= 0) throw new Error(`Invalid price for ${stock.symbol}`);
      orders.push({
        action: diff > 0 ? "BUY" : "SELL",
        symbol: stock.symbol,
        shares: Math.abs(diff) / price, // fractional shares allowed
        amount: Math.abs(diff),
      });
    }
    // Sell first, so there is cash available to buy
    return orders.sort((a, b) => b.action.localeCompare(a.action));
  }
}

const meta = new Stock("META", 100);
const aapl = new Stock("AAPL", 50);

const portfolio = new Portfolio(
  [{ stock: meta, shares: 7 }, { stock: aapl, shares: 6 }], // $700 + $300
  [{ stock: meta, weight: 0.4 }, { stock: aapl, weight: 0.6 }],
);

console.table(portfolio.rebalance());
