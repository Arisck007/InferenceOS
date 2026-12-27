import { preflight, signedInGet } from '../../src/endpoint.js'
import { MOCK_LABEL } from '../../src/mock-label.js'
import { dailyCloses, lastFinishedSession } from '../../src/market/prices.js'
import { readInstrument, readRange } from '../../src/query.js'

/** GET /api/market/history?symbol=AAPL&from=2026-01-01&to=2026-12-31: mock daily closes. */
export const GET = signedInGet((query, now) => {
  const { symbol, firstPriceDate } = readInstrument(query)
  const { from, to } = readRange(query, { from: firstPriceDate, to: lastFinishedSession(now) })
  return { ...MOCK_LABEL, symbol, currency: 'USD', closes: dailyCloses(symbol, from, to, now) }
})

export const OPTIONS = preflight
