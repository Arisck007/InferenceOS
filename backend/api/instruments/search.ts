import { preflight, signedInGet } from '../../src/endpoint.js'
import { MOCK_LABEL } from '../../src/mock-label.js'
import { searchInstruments } from '../../src/market/instruments.js'

/** GET /api/instruments/search?q=micro: instruments by symbol or name; all of them without q. */
export const GET = signedInGet((query) => ({
  ...MOCK_LABEL,
  instruments: searchInstruments(query.get('q') ?? ''),
}))

export const OPTIONS = preflight
