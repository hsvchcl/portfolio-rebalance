export interface Stock {
  readonly symbol: string;
  /** Last available price. */
  currentPrice(): number;
}

export interface Holding {
  stock: Stock;
  shares: number;
}

export interface Allocation {
  stock: Stock;
  /** Target fraction of the portfolio's value: 0.4 means 40%. */
  weight: number;
}

export interface Order {
  symbol: string;
  action: "BUY" | "SELL";
  shares: number;
  /** Money moved by the order (shares * price). */
  amount: number;
}

/** Differences under one cent are floating point noise, not real trades. */
const MIN_TRADE_AMOUNT = 0.01;
const WEIGHT_EPSILON = 1e-9;

export class Portfolio {
  private readonly holdings: Holding[];
  private readonly allocation: Allocation[];

  constructor(holdings: Holding[], allocation: Allocation[]) {
    assertUniqueSymbols(holdings);
    assertUniqueSymbols(allocation);

    if (holdings.some(({ shares }) => !Number.isFinite(shares) || shares < 0)) {
      throw new Error("Shares must be zero or positive");
    }
    if (allocation.some(({ weight }) => !Number.isFinite(weight) || weight < 0)) {
      throw new Error("Weights must be zero or positive");
    }
    // Compared with a tolerance because 0.1 + 0.2 !== 0.3 in floating point.
    const totalWeight = allocation.reduce((sum, { weight }) => sum + weight, 0);
    if (Math.abs(totalWeight - 1) > WEIGHT_EPSILON) {
      throw new Error(`Allocation must add up to 1, got ${totalWeight}`);
    }

    this.holdings = holdings;
    this.allocation = allocation;
  }

  /**
   * Returns the orders that take the portfolio to its target allocation.
   * It only computes them: executing orders is a separate responsibility.
   */
  rebalance(): Order[] {
    // Merge both collections by symbol. A stock may be only held (target 0%,
    // so it is fully sold) or only allocated (0 shares, so it is bought).
    const positions = new Map<string, { price: number; shares: number; weight: number }>();
    for (const { stock, shares } of this.holdings) {
      positions.set(stock.symbol, { price: priceOf(stock), shares, weight: 0 });
    }
    for (const { stock, weight } of this.allocation) {
      const held = positions.get(stock.symbol);
      if (held) held.weight = weight;
      else positions.set(stock.symbol, { price: priceOf(stock), shares: 0, weight });
    }

    // Each price was read once above, so the total and every order share the
    // same snapshot even if the market moves while we calculate.
    let total = 0;
    for (const { price, shares } of positions.values()) total += price * shares;

    const orders: Order[] = [];
    for (const [symbol, { price, shares, weight }] of positions) {
      // Positive: shares missing to reach the target. Negative: shares in excess.
      const difference = (total * weight) / price - shares;
      const amount = Math.abs(difference) * price;
      if (amount < MIN_TRADE_AMOUNT) continue;

      orders.push({
        symbol,
        action: difference > 0 ? "BUY" : "SELL",
        shares: Math.abs(difference),
        amount,
      });
    }

    // Sells go first because they provide the cash for the buys.
    return orders.sort((a, b) => b.action.localeCompare(a.action));
  }
}

/** A zero or invalid price would silently produce infinite or NaN orders. */
function priceOf(stock: Stock): number {
  const price = stock.currentPrice();
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Invalid price for ${stock.symbol}: ${price}`);
  }
  return price;
}

function assertUniqueSymbols(items: { stock: Stock }[]): void {
  if (new Set(items.map(({ stock }) => stock.symbol)).size !== items.length) {
    throw new Error("Each stock can only appear once");
  }
}
