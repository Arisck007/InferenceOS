import { HttpError } from './http-error.js'

export interface AuthConfig {
  supabaseUrl: string | undefined
  /** The public key; Supabase requires it on every request. */
  anonKey: string | undefined
}

const TIMEOUT_MS = 5_000

/**
 * Checks the caller's access token with Supabase Auth and returns the user id.
 * Fails closed: without settings, or if Supabase does not answer, nobody gets in.
 */
export async function requireUser(request: Request, config: AuthConfig, fetcher: typeof fetch = fetch): Promise<string> {
  const token = /^Bearer (\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1]
  if (!token) throw new HttpError(401, 'unauthorized', 'Sign in to use this endpoint.')

  const unavailable = new HttpError(503, 'auth_unavailable', 'Sign-in cannot be checked right now. Try again shortly.')
  if (!config.supabaseUrl || !config.anonKey) throw unavailable

  let response: Response
  let user: unknown
  try {
    response = await fetcher(`${config.supabaseUrl}/auth/v1/user`, {
      headers: { apikey: config.anonKey, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    user = response.ok ? await response.json() : null
  } catch {
    throw unavailable
  }

  if (response.status === 401 || response.status === 403) {
    throw new HttpError(401, 'unauthorized', 'Your session has ended. Sign in again.')
  }
  if (typeof user !== 'object' || user === null || !('id' in user) || typeof user.id !== 'string') throw unavailable
  return user.id
}
