import { test } from "node:test";
import assert from "node:assert/strict";
import { Portfolio, type Order, type Stock } from "./portfolio.ts";

const stock = (symbol: string, price: number): Stock => ({ symbol, currentPrice: () => price });

const META = stock("META", 100);
const AAPL = stock("AAPL", 50);
const target = [
  { stock: META, weight: 0.4 },
  { stock: AAPL, weight: 0.6 },
];

const amountOf = (orders: Order[], action: Order["action"]) =>
  orders.filter((o) => o.action === action).reduce((sum, o) => sum + o.amount, 0);

test("sells the excess and buys what is missing", () => {
  // Total 1000: META 800 -> 400, AAPL 200 -> 600
  const portfolio = new Portfolio(
    [{ stock: META, shares: 8 }, { stock: AAPL, shares: 4 }],
    target,
  );
  assert.deepEqual(portfolio.rebalance(), [
    { symbol: "META", action: "SELL", shares: 4, amount: 400 },
    { symbol: "AAPL", action: "BUY", shares: 8, amount: 400 },
  ]);
});

test("returns no orders when already balanced", () => {
  const portfolio = new Portfolio(
    [{ stock: META, shares: 4 }, { stock: AAPL, shares: 12 }],
    target,
  );
  assert.deepEqual(portfolio.rebalance(), []);
});

test("returns no orders for an empty portfolio", () => {
  assert.deepEqual(new Portfolio([], target).rebalance(), []);
});

test("fully sells a stock that is not in the allocation", () => {
  const TSLA = stock("TSLA", 200);
  const orders = new Portfolio([{ stock: TSLA, shares: 5 }], target).rebalance();
  assert.deepEqual(orders[0], { symbol: "TSLA", action: "SELL", shares: 5, amount: 1000 });
  assert.equal(orders.length, 3);
});

test("supports fractional shares and buys exactly what it sells", () => {
  const A = stock("A", 33.33);
  const B = stock("B", 7.77);
  const C = stock("C", 451.19);
  const orders = new Portfolio(
    [{ stock: A, shares: 10.5 }, { stock: B, shares: 3 }],
    [{ stock: A, weight: 0.1 }, { stock: B, weight: 0.2 }, { stock: C, weight: 0.7 }],
  ).rebalance();
  assert.ok(Math.abs(amountOf(orders, "BUY") - amountOf(orders, "SELL")) < 1e-6);
});

test("accepts weights with floating point error (0.1 + 0.2 + 0.7)", () => {
  assert.doesNotThrow(
    () => new Portfolio([], [0.1, 0.2, 0.7].map((weight, i) => ({ stock: stock(`S${i}`, 1), weight }))),
  );
});

test("reads each price only once per rebalance", () => {
  let reads = 0;
  const moving: Stock = { symbol: "MOV", currentPrice: () => 100 + reads++ };
  new Portfolio([{ stock: moving, shares: 1 }], [{ stock: moving, weight: 1 }]).rebalance();
  assert.equal(reads, 1);
});

test("rejects invalid allocations", () => {
  assert.throws(() => new Portfolio([], []), /add up to 1/);
  assert.throws(() => new Portfolio([], [{ stock: META, weight: 0.9 }]), /add up to 1/);
  assert.throws(
    () => new Portfolio([], [{ stock: META, weight: 1.5 }, { stock: AAPL, weight: -0.5 }]),
    /Weights/,
  );
});

test("rejects negative shares and duplicated stocks", () => {
  assert.throws(() => new Portfolio([{ stock: META, shares: -1 }], target), /Shares/);
  assert.throws(
    () => new Portfolio([{ stock: META, shares: 1 }, { stock: META, shares: 2 }], target),
    /only appear once/,
  );
});

test("rejects invalid prices", () => {
  for (const price of [0, -1, NaN, Infinity]) {
    const bad = stock("BAD", price);
    const portfolio = new Portfolio([{ stock: bad, shares: 1 }], [{ stock: bad, weight: 1 }]);
    assert.throws(() => portfolio.rebalance(), /Invalid price/);
  }
});
