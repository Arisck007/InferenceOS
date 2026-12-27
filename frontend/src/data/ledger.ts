import { useQuery } from '@tanstack/react-query'
import { ALL_PORTFOLIOS } from '../app/scope'
import type { Transaction } from '../engine/holdings'
import { getFromApi, listTransactions, type Account } from './api'
import { usePortfolios } from './portfolios'

/** Built-in test data, offered next to the user's own portfolios and never saved to an account. */
export const TEST_PORTFOLIO = { id: 'test-100k', name: 'Test portfolio ($100K)' }

interface SampleResponse {
  accounts: (Account & { portfolioId: string })[]
  transactions: Transaction[]
}

export interface PortfolioLedger {
  accounts: Account[]
  /** Oldest first, the order in which they are replayed. */
  transactions: Transaction[]
}

/** The accounts and transactions of one portfolio, or of all the user's own portfolios. */
export function useLedger(portfolioId: string) {
  const isTest = portfolioId === TEST_PORTFOLIO.id
  const portfolios = usePortfolios()
  const saved = useQuery({ queryKey: ['transactions'], queryFn: listTransactions, enabled: !isTest })
  const sample = useQuery({
    queryKey: ['sample'],
    queryFn: () => getFromApi<SampleResponse>('sample'),
    enabled: isTest,
    staleTime: Infinity,
  })

  const accounts = isTest
    ? sample.data?.accounts.filter((account) => account.portfolioId === portfolioId)
    : portfolios.data
        ?.filter(({ id }) => portfolioId === ALL_PORTFOLIOS || id === portfolioId)
        .flatMap((portfolio) => portfolio.accounts)
  const all = isTest ? sample.data?.transactions : saved.data
  const ids = new Set(accounts?.map(({ id }) => id))
  const data: PortfolioLedger | undefined =
    accounts && all && { accounts, transactions: all.filter(({ accountId }) => ids.has(accountId)) }

  const queries = isTest ? [sample] : [portfolios, saved]
  return {
    data,
    isTest,
    isError: queries.some(({ isError }) => isError),
    refetch: () => queries.forEach((query) => void query.refetch()),
  }
}
