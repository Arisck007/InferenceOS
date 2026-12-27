import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Currency } from '../app/scope'
import { createAccount, createPortfolio, listPortfolios } from './api'

const key = ['portfolios']

export function usePortfolios() {
  return useQuery({ queryKey: key, queryFn: listPortfolios })
}

export function useCreatePortfolio() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ name }: { name: string }) => createPortfolio(name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

export function useCreateAccount(portfolioId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ name, currency }: { name: string; currency: Currency }) =>
      createAccount(portfolioId, name, currency),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

/** Runs a change, then loads everything again: deleting an account also removes its transactions. */
export function useChange() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (change: () => Promise<void>) => change(),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}
