import type { Currency } from '../../app/scope'
import type { Portfolio } from '../api'

/** Fictional portfolios kept in memory, so tests never reach the database. */
let portfolios: Portfolio[] = []

export function resetPortfolios() {
  portfolios = [
    { id: 'long-term', name: 'Long-term', accounts: [{ id: 'main', name: 'Main account', currency: 'USD' }] },
    { id: 'retirement', name: 'Retirement', accounts: [] },
  ]
}

export async function listPortfolios() {
  return structuredClone(portfolios)
}

export async function createPortfolio(name: string) {
  if (portfolios.some((portfolio) => portfolio.name === name)) throw new Error('This name is already in use.')
  portfolios.push({ id: name, name, accounts: [] })
}

export async function createAccount(portfolioId: string, name: string, currency: Currency) {
  portfolios.find(({ id }) => id === portfolioId)?.accounts.push({ id: name, name, currency })
}
