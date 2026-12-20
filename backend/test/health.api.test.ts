import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET, OPTIONS } from '../api/health.js'

const URL = 'https://api.example/api/health'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

describe('GET /api/health', () => {
  it('reports status, service, environment, commit, branch and server time', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-20T09:30:00Z'))
    vi.stubEnv('VERCEL_ENV', 'preview')
    vi.stubEnv('VERCEL_GIT_COMMIT_SHA', '0123456789abcdef')
    vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'dev')

    const response = GET(new Request(URL))

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toContain('application/json')
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.json()).toEqual({
      status: 'ok',
      service: 'inferenceos-backend',
      environment: 'preview',
      commit: '0123456',
      branch: 'dev',
      time: '2026-12-20T09:30:00.000Z',
    })
  })

  it('allows a frontend origin listed in ALLOWED_ORIGINS', () => {
    vi.stubEnv('ALLOWED_ORIGINS', 'https://inferenceos-frontend-*-class-task1.vercel.app')
    const response = GET(
      new Request(URL, { headers: { Origin: 'https://inferenceos-frontend-git-dev-class-task1.vercel.app' } }),
    )
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
      'https://inferenceos-frontend-git-dev-class-task1.vercel.app',
    )
  })

  it('gives no CORS permission to any other origin', () => {
    vi.stubEnv('ALLOWED_ORIGINS', 'https://inferenceos-frontend.vercel.app')
    const response = GET(new Request(URL, { headers: { Origin: 'https://evil.example' } }))
    expect(response.status).toBe(200)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
})

describe('OPTIONS /api/health', () => {
  it('answers a preflight from the local frontend with 204 and no body', async () => {
    vi.stubEnv('ALLOWED_ORIGINS', '')
    const response = OPTIONS(new Request(URL, { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173' } }))
    expect(response.status).toBe(204)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173')
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, OPTIONS')
    expect(await response.text()).toBe('')
  })
})
