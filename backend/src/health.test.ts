import { describe, expect, it } from 'vitest'
import { healthReport } from './health.js'

describe('healthReport', () => {
  it('combines the deployment details with the server time in UTC', () => {
    const now = new Date('2026-12-20T11:30:00+02:00')
    expect(healthReport({ environment: 'production', commit: 'd1ab0d2', branch: 'main' }, now)).toEqual({
      status: 'ok',
      service: 'inferenceos-backend',
      environment: 'production',
      commit: 'd1ab0d2',
      branch: 'main',
      // 11:30 in Israel (UTC+2) is 09:30 UTC
      time: '2026-12-20T09:30:00.000Z',
    })
  })
})
