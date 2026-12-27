import type { Currency } from '../../app/scope'
import { withTransaction, type Transaction } from '../../engine/holdings'
import type { Portfolio } from '../api'

/** Fictional portfolios kept in memory, so tests never reach the database. */
let portfolios: Portfolio[] = []
let transactions: Transaction[] = []

export function resetPortfolios() {
  transactions = []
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

/** One deposit and two purchases, with round numbers that are easy to check by hand. */
export async function getFromApi(path: string) {
  if (path === 'market/fx') return { rates: [{ date: '2026-12-24', rate: '4.0000' }] }
  if (path === 'instruments/search') return { instruments: [{ symbol: 'ADBE', name: 'Adobe Inc.' }, { symbol: 'VOO', name: 'Vanguard S&P 500 ETF' }] }
  if (path.startsWith('market/quotes?symbols=')) {
    const asOf = '2026-12-24T18:00:00.000Z'
    const quotes = [{ symbol: 'VOO', price: '550.00', asOf }, { symbol: 'ADBE', price: '270.00', asOf }]
    return { quotes: quotes.filter(({ symbol }) => path.includes(symbol)) }
  }
  if (path !== 'sample') throw new Error(`Unexpected request: ${path}`)
  const entry = { accountId: 'test', date: '2026-06-16', currency: 'USD' }
  return {
    accounts: [{ id: 'test', portfolioId: 'test-100k' }, { id: 'other', portfolioId: 'long-term' }],
    transactions: [
      { ...entry, id: '1', type: 'DEPOSIT', amount: '100000.00' },
      { ...entry, id: '2', type: 'DEPOSIT', amount: '5.00', accountId: 'other' },
      { ...entry, id: '3', type: 'BUY', symbol: 'VOO', shares: 100, price: '500.00', fees: '0.00' },
      { ...entry, id: '4', type: 'BUY', symbol: 'ADBE', shares: 100, price: '300.00', fees: '0.00' },
    ],
  }
}

export async function rename(table: 'portfolios' | 'accounts', id: string, name: string) {
  const items = table === 'portfolios' ? portfolios : portfolios.flatMap(({ accounts }) => accounts)
  const item = items.find((candidate) => candidate.id === id)
  if (item) item.name = name
}

export async function deleteAccount(id: string) {
  for (const portfolio of portfolios) portfolio.accounts = portfolio.accounts.filter((account) => account.id !== id)
}

export async function deletePortfolio(id: string) {
  portfolios = portfolios.filter((portfolio) => portfolio.id !== id)
}

export async function listTransactions() {
  return structuredClone(transactions)
}

export async function saveTransaction(entry: Transaction) {
  transactions = withTransaction(transactions, entry.id === '' ? { ...entry, id: `t${transactions.length}` } : entry)
}

export async function deleteTransaction(id: string) {
  transactions = transactions.filter((entry) => entry.id !== id)
}
