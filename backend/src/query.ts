import { badRequest, HttpError } from './http-error.js'
import { isIsoDate, type IsoDate } from './market/dates.js'
import { findInstrument, type Instrument } from './market/instruments.js'

const MAX_SYMBOLS = 50

function normalizeSymbol(text: string): string {
  return text.trim().toUpperCase()
}

/** The `symbols` parameter: a comma-separated list without repeats. */
export function readSymbols(query: URLSearchParams): string[] {
  const symbols = [...new Set((query.get('symbols') ?? '').split(',').map(normalizeSymbol).filter(Boolean))]
  if (symbols.length === 0) throw badRequest('Add at least one symbol, for example symbols=AAPL,VOO.')
  if (symbols.length > MAX_SYMBOLS) throw badRequest(`Ask for at most ${MAX_SYMBOLS} symbols at a time.`)
  return symbols
}

/** The instrument named by the `symbol` parameter. */
export function readInstrument(query: URLSearchParams): Instrument {
  const symbol = normalizeSymbol(query.get('symbol') ?? '')
  if (!symbol) throw badRequest('Add a symbol, for example symbol=AAPL.')
  const instrument = findInstrument(symbol)
  if (!instrument) throw new HttpError(404, 'unknown_symbol', 'There is no instrument with this symbol.')
  return instrument
}

/** The optional `from` and `to` parameters, both included in the range. */
export function readRange(query: URLSearchParams, defaults: { from: IsoDate; to: IsoDate }): { from: IsoDate; to: IsoDate } {
  const from = query.get('from') ?? defaults.from
  const to = query.get('to') ?? defaults.to
  if (!isIsoDate(from) || !isIsoDate(to)) throw badRequest('Write dates as YYYY-MM-DD.')
  if (from > to) throw badRequest('The from date must not be after the to date.')
  return { from, to }
}
