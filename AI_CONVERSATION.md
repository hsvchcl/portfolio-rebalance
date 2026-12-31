# Conversación con IA (extracto)

Esta conversación produjo la primera versión (primer commit), que después se reemplazó por la actual.

Extracto real de una conversación con Claude del 31 de diciembre de 2026. El chat completo es más largo y trata también otros temas personales. Aquí está solo la parte sobre esta tarea. Lo que se quitó o reemplazó está marcado con `[...]`.

---

**Hans:** pero donde sale la descripcion del desafio?

**Claude:** [...]

Lo que pide, en español:
- **Contexto:** estás construyendo un módulo de gestión de portafolios para una app de inversiones y trading personal.
- **Clase `Portfolio`:** simple, con una colección de acciones (`Stocks`). Asume que cada `Stock` tiene un método "Current Price" que recibe el último precio disponible.
- **Distribución objetivo:** el portafolio también guarda cómo quiere repartirse, por ejemplo 40% META y 60% APPL (así lo escriben ellos; es Apple).
- **Método de rebalanceo:** debe indicar qué acciones vender y cuáles comprar para llegar a esa distribución.
- **Comentarios o documentación:** para entender cómo pensaste la solución.
- **Uso de IA:** permitido, pero debes compartir las conversaciones.

[...]

Un ejemplo para aterrizarlo: tienes $1.000, con $700 en META y $300 en Apple. Con un objetivo de 40/60, deberías tener $400 y $600. Entonces el método responde: *vende $300 de META y compra $300 de Apple*.

[...]

---

**Hans:** como seria un script sencillo que hiciera eso? pero eficiente...?

**Claude:** Te armo una versión corta y la pruebo antes de pasártela.

`[... Claude escribió el script, lo ejecutó con el ejemplo y probó además una acción fuera del objetivo, un portafolio vacío, uno ya balanceado y pesos que no suman 100%]`

La idea es simple: calcular cuánto dinero **deberías** tener en cada acción, restar lo que **tienes**, y la diferencia es la orden. Lo probé y funciona:

```ts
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
// SELL META 3 ($300) | BUY AAPL 6 ($300)
```

**Por qué es eficiente:** recorre cada lista una sola vez y el `Map` encuentra cada acción al instante, sin bucles anidados. Solo ordena las pocas órdenes finales.

**Lo que te pueden preguntar**
- **¿Y si tienes una acción fuera del objetivo?** Se vende completa.
- **¿Y si no se permiten fracciones?** Habría que redondear hacia abajo y dejar el resto en efectivo.
- **¿Por qué no usar `number` para dinero real?** Por los decimales. En producción usarías centavos enteros o una librería decimal.

[...]

---

**Hans:** crea el repo en github tengo abierta la seison

`[... Claude creó este repositorio, escribió el README y subió los archivos]`
