import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as profile from '../api/instruments/profile.js'
import * as search from '../api/instruments/search.js'
import * as fx from '../api/market/fx.js'
import * as history from '../api/market/history.js'
import * as quotes from '../api/market/quotes.js'
import * as sample from '../api/sample.js'

const APP = 'https://app.example'

const endpoints = {
  '/api/market/quotes?symbols=AAPL': quotes,
  '/api/market/history?symbol=AAPL': history,
  '/api/market/fx': fx,
  '/api/instruments/search': search,
  '/api/instruments/profile?symbol=AAPL': profile,
  '/api/sample': sample,
}

function request(path: string, headers: Record<string, string> = { Authorization: 'Bearer good' }): Request {
  return new Request(`https://api.example${path}`, { headers: { Origin: APP, ...headers } })
}

async function get(endpoint: { GET: typeof quotes.GET }, path: string) {
  const response = await endpoint.GET(request(path))
  const body = (await response.json()) as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  return { status: response.status, body }
}

beforeEach(() => {
  vi.stubEnv('ALLOWED_ORIGINS', APP)
  vi.stubEnv('SUPABASE_URL', 'https://project.example')
  vi.stubEnv('SUPABASE_ANON_KEY', 'public-key')
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ id: 'user-1' })))
  vi.useFakeTimers({ now: new Date('2026-12-27T08:00:00Z'), toFake: ['Date'] })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe.each(Object.entries(endpoints))('GET %s', (path, endpoint) => {
  it('answers a signed-in user and labels the data as mock', async () => {
    const response = await endpoint.GET(request(path))
    expect(response.status).toBe(200)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(APP)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.json()).toMatchObject({
      source: 'mock',
      notice: expect.stringContaining('testing and diagnostics'),
    })
  })

  it('refuses a caller who is not signed in, with a readable error', async () => {
    const response = await endpoint.GET(request(path, {}))
    expect(response.status).toBe(401)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(APP)
    expect(await response.json()).toEqual({
      error: { code: 'unauthorized', message: 'Sign in to use this endpoint.' },
    })
  })

  it('answers a preflight without a token', async () => {
    expect((await endpoint.OPTIONS(request(path, {}))).status).toBe(204)
  })
})

describe('quotes', () => {
  it('returns each symbol once and lists the unknown ones', async () => {
    const { body } = await get(quotes, '/api/market/quotes?symbols=voo,%20AAPL,VOO,NOPE')
    expect(body.quotes.map(({ symbol }: { symbol: string }) => symbol)).toEqual(['VOO', 'AAPL'])
    expect(body.unknownSymbols).toEqual(['NOPE'])
    expect(body.marketOpen).toBe(false)
  })

  it('asks for one to 50 symbols', async () => {
    const tooMany = Array.from({ length: 51 }, (_, i) => `S${i}`).join(',')
    expect((await get(quotes, '/api/market/quotes')).status).toBe(400)
    expect((await get(quotes, `/api/market/quotes?symbols=${tooMany}`)).status).toBe(400)
  })
})

describe('history', () => {
  it('returns the closes in the range', async () => {
    const { body } = await get(history, '/api/market/history?symbol=aapl&from=2026-12-23&to=2026-12-27')
    expect(body.closes.map(({ date }: { date: string }) => date)).toEqual(['2026-12-23', '2026-12-24'])
  })

  it('returns several symbols in one request', async () => {
    const { body } = await get(history, '/api/market/history?symbols=AAPL,VOO,NOPE&from=2026-12-23')
    const single = await get(history, '/api/market/history?symbol=VOO&from=2026-12-23')
    expect(body.histories.map(({ symbol }: { symbol: string }) => symbol)).toEqual(['AAPL', 'VOO'])
    expect(body.histories[1].closes).toEqual(single.body.closes)
    expect(body.unknownSymbols).toEqual(['NOPE'])
  })

  it('explains a wrong symbol or range', async () => {
    const cases = [
      ['', 400],
      ['?symbols=', 400],
      ['?symbol=NOPE', 404],
      ['?symbol=AAPL&from=2026-02-30', 400],
      ['?symbol=AAPL&from=2026-12-24&to=2026-12-01', 400],
    ] as const
    for (const [query, status] of cases) {
      expect((await get(history, `/api/market/history${query}`)).status, query).toBe(status)
    }
  })
})

describe('fx', () => {
  it('returns the latest rate, or the rate in force on a past weekend', async () => {
    expect((await get(fx, '/api/market/fx')).body.rates).toMatchObject([{ date: '2026-12-24' }])
    expect((await get(fx, '/api/market/fx?to=2026-12-20')).body.rates).toMatchObject([{ date: '2026-12-18' }])
  })
})

describe('profile', () => {
  it('dates its ratios with the last close', async () => {
    const { body } = await get(profile, '/api/instruments/profile?symbol=VOO')
    expect(body).toMatchObject({ priceDate: '2026-12-24', profile: { symbol: 'VOO', figures: null } })
  })
})

describe('unexpected errors', () => {
  it('are logged on the server and not described to the caller', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.setSystemTime(new Date('2020-06-01T16:00:00Z')) // before the first mock price
    const { status, body } = await get(quotes, '/api/market/quotes?symbols=AAPL')
    expect(status).toBe(500)
    expect(body).toEqual({ error: { code: 'internal_error', message: 'Something went wrong. Try again.' } })
    expect(log).toHaveBeenCalledOnce()
  })
})
