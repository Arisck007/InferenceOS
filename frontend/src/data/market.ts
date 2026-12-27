import { useQuery } from '@tanstack/react-query'
import type { Transaction } from '../engine/holdings'
import type { MarketDay, SessionQuote } from '../engine/performance'
import { getFromApi } from './api'

const REFRESH_MS = 2 * 60_000

export interface Instrument {
  symbol: string
  name: string
}

/** The companies and funds that have mock prices. */
export function useInstruments() {
  return useQuery({
    queryKey: ['instruments'],
    queryFn: async () => (await getFromApi<{ instruments: Instrument[] }>('instruments/search')).instruments,
    staleTime: Infinity,
  })
}

interface Quote extends SessionQuote {
  changePercent: string
  asOf: string
}

export type Market = Awaited<ReturnType<typeof loadMarket>>

async function loadMarket(symbols: readonly string[]) {
  const [fx, { quotes, marketOpen }] = await Promise.all([
    getFromApi<{ rates: { rate: string }[] }>('market/fx'),
    symbols.length === 0
      ? { quotes: [], marketOpen: false }
      : getFromApi<{ quotes: Quote[]; marketOpen: boolean }>(`market/quotes?symbols=${symbols.join(',')}`),
  ])
  const usdIls = fx.rates.at(-1)?.rate
  if (!usdIls) throw new Error('No USD/ILS rate')
  const prices = new Map(quotes.map(({ symbol, price }) => [symbol, price]))
  return { usdIls, asOf: quotes[0]?.asOf, isOpen: marketOpen, quotes, prices }
}

const tradedSymbols = (transactions: readonly Transaction[] = []) =>
  [...new Set(transactions.flatMap((entry) => ('symbol' in entry ? [entry.symbol] : [])))].sort()

/** Prices and the USD/ILS rate for the traded symbols, refreshed every two minutes. */
export function useMarket(transactions: readonly Transaction[] | undefined) {
  const symbols = tradedSymbols(transactions)
  return useQuery({
    queryKey: ['market', symbols],
    queryFn: () => loadMarket(symbols),
    enabled: transactions !== undefined,
    refetchInterval: REFRESH_MS,
  })
}

async function loadHistory(symbols: readonly string[], from: string): Promise<MarketDay[]> {
  const [fx, { histories }] = await Promise.all([
    getFromApi<{ rates: { date: string; rate: string }[] }>(`market/fx?from=${from}`),
    symbols.length === 0
      ? { histories: [] }
      : getFromApi<{ histories: { symbol: string; closes: { date: string; close: string }[] }[] }>(
          `market/history?symbols=${symbols.join(',')}&from=${from}`,
        ),
  ])
  const days = new Map(fx.rates.map(({ date, rate }) => [date, { date, usdIls: rate, prices: new Map<string, string>() }]))
  for (const { symbol, closes } of histories) {
    for (const { date, close } of closes) days.get(date)?.prices.set(symbol, close)
  }
  return [...days.values()]
}

/** Daily closes and rates since the first transaction. */
export function useHistory(transactions: readonly Transaction[] | undefined) {
  const symbols = tradedSymbols(transactions)
  const first = transactions?.[0]?.date
  // A week earlier, so the range always has a trading day, even if the first transaction is from today.
  const from = first && new Date(Date.parse(first) - 7 * 86_400_000).toISOString().slice(0, 10)
  return useQuery({
    queryKey: ['history', symbols, from],
    queryFn: () => loadHistory(symbols, from ?? ''),
    enabled: from !== undefined,
  })
}
