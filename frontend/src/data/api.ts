import type { Currency } from '../app/scope'
import type { Transaction } from '../engine/holdings'
import { toRow, toTransaction, type TransactionRow } from './rows'
import { supabase } from './supabase'

export interface Account {
  id: string
  name: string
  currency: Currency
}

export interface Portfolio {
  id: string
  name: string
  accounts: Account[]
}

const UNIQUE_VIOLATION = '23505'
const DELETE_FAILED = 'This could not be deleted. Try again.'

function check(error: { code: string } | null) {
  if (!error) return
  throw new Error(
    error.code === UNIQUE_VIOLATION ? 'This name is already in use.' : 'This could not be saved. Try again.',
  )
}

/** The signed-in user's portfolios with their accounts; the database returns no one else's. */
export async function listPortfolios(): Promise<Portfolio[]> {
  const { data, error } = await supabase
    .from('portfolios')
    .select('id, name, accounts(id, name, currency)')
    .order('created_at')
    .order('created_at', { referencedTable: 'accounts' })
  if (error) throw new Error('Your portfolios could not be loaded.')
  return data
}

export async function createPortfolio(name: string): Promise<void> {
  check((await supabase.from('portfolios').insert({ name })).error)
}

export async function createAccount(portfolioId: string, name: string, currency: Currency): Promise<void> {
  check((await supabase.from('accounts').insert({ portfolio_id: portfolioId, name, currency })).error)
}

/** Reads from the backend API with the user's access token. */
export async function getFromApi<T>(path: string): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const response = await fetch(`${import.meta.env.VITE_API_URL}/api/${path}`, {
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}` },
  })
  if (!response.ok) throw new Error(`The API answered ${response.status}`)
  return (await response.json()) as T
}

export type NamedTable = 'portfolios' | 'accounts'

export async function rename(table: NamedTable, id: string, name: string): Promise<void> {
  check((await supabase.from(table).update({ name }).eq('id', id)).error)
}

export async function deleteAccount(id: string): Promise<void> {
  if ((await supabase.from('accounts').delete().eq('id', id)).error) throw new Error(DELETE_FAILED)
}

/** Deletes the accounts first: the database refuses to delete a portfolio that still has any. */
export async function deletePortfolio(id: string): Promise<void> {
  if ((await supabase.from('accounts').delete().eq('portfolio_id', id)).error) throw new Error(DELETE_FAILED)
  if ((await supabase.from('portfolios').delete().eq('id', id)).error) throw new Error(DELETE_FAILED)
}

/** The user's whole ledger, in the order it is replayed: by date, then in the order of entry. */
export async function listTransactions(): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    // Amounts travel as text, so no precision is lost on the way.
    .select(
      'id, account_id, type, trade_date, currency, symbol, shares, price::text, fees::text, amount::text, tax_withheld::text, to_currency, to_amount::text, notes',
    )
    .order('trade_date')
    .order('created_at')
    .order('id')
    .overrideTypes<TransactionRow[], { merge: false }>()
  if (error) throw new Error('Your transactions could not be loaded.')
  return data.map(toTransaction)
}

/** Adds a transaction with an empty id, or updates a saved one. */
export async function saveTransaction(entry: Transaction): Promise<void> {
  const row = toRow(entry)
  const table = supabase.from('transactions')
  check((await (entry.id === '' ? table.insert(row) : table.update(row).eq('id', entry.id))).error)
}

export async function deleteTransaction(id: string): Promise<void> {
  if ((await supabase.from('transactions').delete().eq('id', id)).error) throw new Error(DELETE_FAILED)
}
