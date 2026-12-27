import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type Auth, type AuthClient } from './context'

const messages: Record<string, string> = {
  invalid_credentials: 'Authentication failed. Check your email and password.',
  email_not_confirmed: 'Confirm your email first: open the link we sent you.',
  weak_password: 'This password is too easy to guess. Choose a stronger one.',
  over_email_send_rate_limit: 'Too many emails were requested. Wait a while and try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes and try again.',
}

/** Waits for an auth request. Unknown errors never show their technical text. */
async function attempt(request: Promise<{ error: { code?: string | undefined } | null }>): Promise<string | null> {
  const { error } = await request
  return error && (messages[error.code ?? ''] ?? 'Something went wrong. Check your connection and try again.')
}

export function AuthProvider({ client, children }: { client: AuthClient; children: ReactNode }) {
  const [session, setSession] = useState<Pick<Auth, 'status' | 'email'>>({ status: 'loading', email: null })

  // Supabase reports the stored session on start, then every sign-in and sign-out.
  useEffect(() => {
    const { data } = client.onAuthStateChange((_event, current) => {
      setSession(
        current
          ? { status: 'signed-in', email: current.user.email ?? null }
          : { status: 'signed-out', email: null },
      )
    })
    return () => data.subscription.unsubscribe()
  }, [client])

  const value = useMemo<Auth>(
    () => ({
      ...session,
      signIn: (email, password) => attempt(client.signInWithPassword({ email, password })),
      createAccount: (email, password) =>
        attempt(client.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })),
      // This browser only: other devices stay signed in.
      signOut: () => attempt(client.signOut({ scope: 'local' })),
    }),
    [client, session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
