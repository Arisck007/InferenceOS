import { Decimal } from 'decimal.js'

export type Currency = 'USD' | 'ILS'

/** Ledger entries as the API sends them: money and prices are decimal strings. */
export type Transaction = { id: string; accountId: string; date: string; notes?: string } & (
  | { type: 'BUY' | 'SELL'; symbol: string; shares: number; price: string; fees: string; currency: Currency }
  | { type: 'DEPOSIT' | 'WITHDRAWAL' | 'FEE'; amount: string; currency: Currency }
  | { type: 'DIVIDEND'; symbol: string; grossAmount: string; taxWithheld: string; currency: Currency }
  | { type: 'FX_CONVERSION'; fromCurrency: Currency; fromAmount: string; toCurrency: Currency; toAmount: string }
)

interface Lot {
  shares: number
  /** What the lot cost, including its share of the buying fee. */
  cost: Decimal
}

export interface Position {
  symbol: string
  shares: number
  cost: Decimal
}

export interface Ledger {
  cash: Record<Currency, Decimal>
  positions: Position[]
}

/** Rebuilds cash and open positions from transactions in ledger order. Sells use the oldest lots first. */
export function replay(transactions: readonly Transaction[]): Ledger {
  const cash = { USD: new Decimal(0), ILS: new Decimal(0) }
  const lots = new Map<string, Lot[]>()
  const add = (currency: Currency, amount: Decimal) => (cash[currency] = cash[currency].plus(amount))

  for (const entry of transactions) {
    switch (entry.type) {
      case 'DEPOSIT':
        add(entry.currency, new Decimal(entry.amount))
        break
      case 'WITHDRAWAL':
      case 'FEE':
        add(entry.currency, new Decimal(entry.amount).neg())
        break
      case 'DIVIDEND':
        add(entry.currency, new Decimal(entry.grossAmount).minus(entry.taxWithheld))
        break
      case 'FX_CONVERSION':
        add(entry.fromCurrency, new Decimal(entry.fromAmount).neg())
        add(entry.toCurrency, new Decimal(entry.toAmount))
        break
      case 'BUY': {
        const cost = new Decimal(entry.price).times(entry.shares).plus(entry.fees)
        add(entry.currency, cost.neg())
        lots.set(entry.symbol, [...(lots.get(entry.symbol) ?? []), { shares: entry.shares, cost }])
        break
      }
      case 'SELL':
        add(entry.currency, new Decimal(entry.price).times(entry.shares).minus(entry.fees))
        lots.set(entry.symbol, sellOldest(entry.symbol, lots.get(entry.symbol) ?? [], entry.shares))
    }
  }

  const positions = [...lots]
    .filter(([, open]) => open.length > 0)
    .map(([symbol, open]) => ({
      symbol,
      shares: open.reduce((sum, lot) => sum + lot.shares, 0),
      cost: open.reduce((sum, lot) => sum.plus(lot.cost), new Decimal(0)),
    }))
  return { cash, positions }
}

/** Replays each account on its own, because a sale can only use shares held in the same account, then adds them up. */
export function replayAccounts(transactions: readonly Transaction[]): Ledger {
  const cash = { USD: new Decimal(0), ILS: new Decimal(0) }
  const positions = new Map<string, Position>()
  for (const accountId of new Set(transactions.map((entry) => entry.accountId))) {
    const account = replay(transactions.filter((entry) => entry.accountId === accountId))
    cash.USD = cash.USD.plus(account.cash.USD)
    cash.ILS = cash.ILS.plus(account.cash.ILS)
    for (const { symbol, shares, cost } of account.positions) {
      const known = positions.get(symbol)
      positions.set(symbol, { symbol, shares: shares + (known?.shares ?? 0), cost: cost.plus(known?.cost ?? 0) })
    }
  }
  return { cash, positions: [...positions.values()] }
}

/** The ledger with a transaction added, or replaced if its id is known. Oldest first. */
export function withTransaction(transactions: readonly Transaction[], changed: Transaction): Transaction[] {
  const isKnown = transactions.some(({ id }) => id === changed.id)
  const next = isKnown
    ? transactions.map((entry) => (entry.id === changed.id ? changed : entry))
    : [...transactions, changed]
  return next.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}

function sellOldest(symbol: string, lots: readonly Lot[], shares: number): Lot[] {
  let left = shares
  const open: Lot[] = []
  for (const lot of lots) {
    const sold = Math.min(left, lot.shares)
    left -= sold
    const kept = lot.shares - sold
    if (kept > 0) open.push({ shares: kept, cost: lot.cost.times(kept).div(lot.shares) })
  }
  if (left > 0) throw new RangeError(`Cannot sell more ${symbol} shares than are held`)
  return open
}

export interface Holding extends Position {
  price: Decimal
  averageCost: Decimal
  value: Decimal
  profit: Decimal
  /** Percent of the cost. */
  profitPercent: Decimal
  /** Percent of net liquidity. */
  weight: Decimal
}

export interface Valuation {
  cash: Decimal
  invested: Decimal
  netLiquidity: Decimal
  profit: Decimal
  /** Largest first. */
  holdings: Holding[]
}

/** Values a ledger in dollars, with prices in dollars and shekels per dollar. */
export function valuate(ledger: Ledger, prices: ReadonlyMap<string, string>, usdIls: string): Valuation {
  const valued = ledger.positions.map((position) => {
    const quoted = prices.get(position.symbol)
    if (quoted === undefined) throw new RangeError(`No price for ${position.symbol}`)
    const price = new Decimal(quoted)
    return { ...position, price, value: price.times(position.shares) }
  })
  const total = (amounts: Decimal[]) => amounts.reduce((sum, amount) => sum.plus(amount), new Decimal(0))
  const cash = ledger.cash.USD.plus(ledger.cash.ILS.div(usdIls))
  const invested = total(valued.map(({ value }) => value))
  const netLiquidity = cash.plus(invested)

  const holdings = valued
    .map((position) => {
      const profit = position.value.minus(position.cost)
      return {
        ...position,
        averageCost: position.cost.div(position.shares),
        profit,
        profitPercent: profit.div(position.cost).times(100),
        weight: position.value.div(netLiquidity).times(100),
      }
    })
    .sort((a, b) => b.value.comparedTo(a.value))
  return { cash, invested, netLiquidity, profit: total(holdings.map(({ profit }) => profit)), holdings }
}
