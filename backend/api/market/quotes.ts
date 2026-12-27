import { preflight, signedInGet } from '../../src/endpoint.js'
import { MOCK_LABEL } from '../../src/mock-label.js'
import { marketStateAt } from '../../src/market/calendar.js'
import { findInstrument } from '../../src/market/instruments.js'
import { quoteAt } from '../../src/market/prices.js'
import { readSymbols } from '../../src/query.js'

/** GET /api/market/quotes?symbols=AAPL,VOO: the current mock price of each symbol. */
export const GET = signedInGet((query, now) => {
  const symbols = readSymbols(query)
  return {
    ...MOCK_LABEL,
    marketOpen: marketStateAt(now).isOpen,
    quotes: symbols.filter((symbol) => findInstrument(symbol)).map((symbol) => quoteAt(symbol, now)),
    unknownSymbols: symbols.filter((symbol) => !findInstrument(symbol)),
  }
})

export const OPTIONS = preflight
