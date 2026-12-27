import { preflight, signedInGet } from '../src/endpoint.js'
import { MOCK_LABEL } from '../src/mock-label.js'
import { sampleData } from '../src/sample/data.js'

/** GET /api/sample: fictional portfolios, transactions, orders and buy ladders. */
export const GET = signedInGet(() => ({ ...MOCK_LABEL, ...sampleData() }))

export const OPTIONS = preflight
