import { corsHeaders, parseAllowedOrigins } from '../src/cors.js'
import { readDeployInfo } from '../src/environment.js'
import { healthReport } from '../src/health.js'

/**
 * GET /api/health: reports that the API is running, in which environment,
 * and from which commit. Public: it returns no user or portfolio data.
 */
export function GET(request: Request): Response {
  const allowed = parseAllowedOrigins(process.env.ALLOWED_ORIGINS)
  const report = healthReport(readDeployInfo(process.env), new Date())
  return Response.json(report, {
    headers: {
      ...corsHeaders(request.headers.get('Origin'), allowed),
      'Cache-Control': 'no-store',
    },
  })
}

/** CORS preflight. */
export function OPTIONS(request: Request): Response {
  const allowed = parseAllowedOrigins(process.env.ALLOWED_ORIGINS)
  return new Response(null, {
    status: 204,
    headers: corsHeaders(request.headers.get('Origin'), allowed),
  })
}
