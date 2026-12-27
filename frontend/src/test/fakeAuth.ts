import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import type { AuthClient } from '../auth/context'

export const EMAIL = 'daniel@example.com'
export const PASSWORD = 'correct horse'

const session = { user: { email: EMAIL } } as Session

/** An in-memory stand-in for Supabase Auth that knows one user. */
export function fakeAuth({ signedIn = false } = {}): AuthClient {
  let notify: (event: AuthChangeEvent, session: Session | null) => void = () => {}
  const client = {
    onAuthStateChange(callback: typeof notify) {
      notify = callback
      callback('INITIAL_SESSION', signedIn ? session : null)
      return { data: { subscription: { unsubscribe() {} } } }
    },
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      if (email !== EMAIL || password !== PASSWORD) return { error: { code: 'invalid_credentials' } }
      notify('SIGNED_IN', session)
      return { error: null }
    },
    async signUp() {
      return { error: null }
    },
    async signOut() {
      notify('SIGNED_OUT', null)
      return { error: null }
    },
  }
  return client as unknown as AuthClient
}
