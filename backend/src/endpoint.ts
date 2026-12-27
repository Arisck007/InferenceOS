import { requireUser } from './auth.js'
import { corsHeaders, parseAllowedOrigins } from './cors.js'
import { HttpError } from './http-error.js'

type Handler = (request: Request) => Response | Promise<Response>

function baseHeaders(request: Request): Record<string, string> {
  return {
    ...corsHeaders(request.headers.get('Origin'), parseAllowedOrigins(process.env.ALLOWED_ORIGINS)),
    'Cache-Control': 'no-store',
  }
}

/** Answers a CORS preflight. */
export const preflight: Handler = (request) => new Response(null, { status: 204, headers: baseHeaders(request) })

/**
 * A GET endpoint for signed-in users. The token is checked before the query is
 * read. Unexpected errors are logged on the server and never described to the caller.
 */
export function signedInGet(answer: (query: URLSearchParams, now: Date) => unknown): Handler {
  return async (request) => {
    const headers = baseHeaders(request)
    try {
      await requireUser(request, { supabaseUrl: process.env.SUPABASE_URL, anonKey: process.env.SUPABASE_ANON_KEY })
      return Response.json(answer(new URL(request.url).searchParams, new Date()), { headers })
    } catch (error) {
      const known = error instanceof HttpError
      if (!known) console.error(error)
      const { status, code, message } = known
        ? error
        : new HttpError(500, 'internal_error', 'Something went wrong. Try again.')
      return Response.json({ error: { code, message } }, { status, headers })
    }
  }
}
