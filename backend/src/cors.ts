/** Origins allowed when ALLOWED_ORIGINS is not set: the local frontend only. */
export const DEFAULT_ALLOWED_ORIGINS: readonly string[] = ['http://localhost:5173']

/**
 * Parses a comma-separated list of origins. An entry may contain "*", which
 * matches one address segment made of lowercase letters, digits and hyphens,
 * so a pattern can cover every preview address of the frontend project.
 */
export function parseAllowedOrigins(value: string | undefined): string[] {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0)
  return origins.length > 0 ? origins : [...DEFAULT_ALLOWED_ORIGINS]
}

function patternToRegExp(pattern: string): RegExp {
  const escaped = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\/]/g, '\\$&'))
    .join('[a-z0-9-]+')
  return new RegExp(`^${escaped}$`)
}

export function isAllowedOrigin(origin: string | null, allowed: readonly string[]): boolean {
  if (!origin) return false
  return allowed.some((entry) =>
    entry.includes('*') ? patternToRegExp(entry).test(origin) : entry === origin,
  )
}

/**
 * CORS headers for a response. An allowed origin is echoed back; any other
 * origin gets no Access-Control-Allow-Origin header, so the browser blocks it.
 */
export function corsHeaders(origin: string | null, allowed: readonly string[]): Record<string, string> {
  const headers: Record<string, string> = { Vary: 'Origin' }
  if (origin && isAllowedOrigin(origin, allowed)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type'
    headers['Access-Control-Max-Age'] = '600'
  }
  return headers
}
