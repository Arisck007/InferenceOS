import { preflight, signedInGet } from '../../src/endpoint.js'
import { MOCK_LABEL } from '../../src/mock-label.js'
import { dailyUsdIls } from '../../src/market/fx.js'
import { lastFinishedSession } from '../../src/market/prices.js'
import { readRange } from '../../src/query.js'

/** GET /api/market/fx: the latest mock USD/ILS rate, or a range with from and to. */
export const GET = signedInGet((query, now) => {
  const latest = lastFinishedSession(now)
  const { from, to } = readRange(query, { from: query.get('to') ?? latest, to: latest })
  return { ...MOCK_LABEL, pair: 'USD/ILS', rates: dailyUsdIls(from, to, now) }
})

export const OPTIONS = preflight
