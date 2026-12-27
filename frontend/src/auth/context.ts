import type { SupabaseClient } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

export type AuthClient = Pick<
  SupabaseClient['auth'],
  'onAuthStateChange' | 'signInWithPassword' | 'signUp' | 'signOut'
>

export interface Auth {
  status: 'loading' | 'signed-out' | 'signed-in'
  email: string | null
  /** Each action resolves to null when it worked, otherwise to a message for the user. */
  signIn: (email: string, password: string) => Promise<string | null>
  createAccount: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<string | null>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}
