import { preflight, signedInGet } from '../../src/endpoint.js'
import { MOCK_LABEL } from '../../src/mock-label.js'
import { companyProfile } from '../../src/market/companies.js'
import { closeCents, lastFinishedSession } from '../../src/market/prices.js'
import { readInstrument } from '../../src/query.js'

/** GET /api/instruments/profile?symbol=AAPL: description and key figures at the last close. */
export const GET = signedInGet((query, now) => {
  const { symbol } = readInstrument(query)
  const priceDate = lastFinishedSession(now)
  return { ...MOCK_LABEL, priceDate, profile: companyProfile(symbol, closeCents(symbol, priceDate)) }
})

export const OPTIONS = preflight
