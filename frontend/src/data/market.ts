import { useQuery } from '@tanstack/react-query'
import type { Transaction } from '../engine/holdings'
import { getFromApi } from './api'

/** Built-in test data, offered next to the user's own portfolios and never saved to an account. */
export const TEST_PORTFOLIO = { id: 'test-100k', name: 'Test portfolio ($100K)' }

export interface SampleResponse {
  accounts: { id: string; portfolioId: string }[]
  transactions: Transaction[]
}

export interface QuotesResponse {
  quotes: { symbol: string; price: string; asOf: string }[]
}

export interface RatesResponse {
  rates: { date: string; rate: string }[]
}

/** The test portfolio's transactions, with the prices and USD/ILS rate needed to value them. */
async function loadTestPortfolio() {
  const [sample, fx] = await Promise.all([getFromApi<SampleResponse>('sample'), getFromApi<RatesResponse>('market/fx')])
  const accounts = new Set(sample.accounts.filter((a) => a.portfolioId === TEST_PORTFOLIO.id).map((a) => a.id))
  const transactions = sample.transactions.filter(({ accountId }) => accounts.has(accountId))
  const symbols = new Set(transactions.flatMap((entry) => ('symbol' in entry ? [entry.symbol] : [])))
  const { quotes } = await getFromApi<QuotesResponse>(`market/quotes?symbols=${[...symbols].join(',')}`)
  const rate = fx.rates.at(-1)?.rate
  if (!rate) throw new Error('No USD/ILS rate')
  return { transactions, quotes, rate }
}

/** Prices refresh every two minutes while the page is open. */
export function useTestPortfolio(enabled: boolean) {
  return useQuery({ queryKey: ['test-portfolio'], queryFn: loadTestPortfolio, enabled, refetchInterval: 2 * 60_000 })
}
