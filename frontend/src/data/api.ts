import type { Currency } from '../app/scope'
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
