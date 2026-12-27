import { useQuery } from '@tanstack/react-query'
import type { Transaction } from '../engine/holdings'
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

async function loadMarket(symbols: readonly string[]) {
  const [fx, market] = await Promise.all([
    getFromApi<{ rates: { rate: string }[] }>('market/fx'),
    symbols.length === 0
      ? { quotes: [] }
      : getFromApi<{ quotes: { symbol: string; price: string; asOf: string }[] }>(
          `market/quotes?symbols=${symbols.join(',')}`,
        ),
  ])
  const usdIls = fx.rates.at(-1)?.rate
  if (!usdIls) throw new Error('No USD/ILS rate')
  return { usdIls, asOf: market.quotes[0]?.asOf, prices: new Map(market.quotes.map((q) => [q.symbol, q.price])) }
}

/** Prices and the USD/ILS rate for the traded symbols, refreshed every two minutes. */
export function useMarket(transactions: readonly Transaction[] | undefined) {
  const symbols = [...new Set(transactions?.flatMap((entry) => ('symbol' in entry ? [entry.symbol] : [])))].sort()
  return useQuery({
    queryKey: ['market', symbols],
    queryFn: () => loadMarket(symbols),
    enabled: transactions !== undefined,
    refetchInterval: REFRESH_MS,
  })
}
