import { describe, expect, it, vi } from 'vitest'
import { requireUser } from './auth.js'

const config = { supabaseUrl: 'https://project.example', anonKey: 'public-key' }

const request = (authorization?: string) =>
  new Request('https://api.example/api/sample', { headers: authorization ? { Authorization: authorization } : {} })

const answering = (status: number, body: unknown) => vi.fn<typeof fetch>(async () => Response.json(body, { status }))

describe('requireUser', () => {
  it('returns the user id for a token Supabase accepts', async () => {
    const fetcher = answering(200, { id: 'user-1' })
    await expect(requireUser(request('Bearer good'), config, fetcher)).resolves.toBe('user-1')
    expect(fetcher).toHaveBeenCalledWith(
      'https://project.example/auth/v1/user',
      expect.objectContaining({ headers: { apikey: 'public-key', Authorization: 'Bearer good' } }),
    )
  })

  it('refuses a missing or malformed token without asking Supabase', async () => {
    const fetcher = answering(200, { id: 'user-1' })
    for (const header of [undefined, 'Bearer', 'Basic abc', 'Bearer two parts']) {
      await expect(requireUser(request(header), config, fetcher)).rejects.toMatchObject({ status: 401 })
    }
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('refuses a token Supabase rejects', async () => {
    for (const status of [401, 403]) {
      await expect(requireUser(request('Bearer old'), config, answering(status, {}))).rejects.toMatchObject({ status: 401 })
    }
  })

  it('lets nobody in when the token cannot be checked', async () => {
    const good = request('Bearer good')
    const offline = vi.fn<typeof fetch>(async () => Promise.reject(new TypeError('offline')))
    const unavailable = { status: 503, code: 'auth_unavailable' }
    await expect(requireUser(good, { ...config, supabaseUrl: undefined })).rejects.toMatchObject(unavailable)
    await expect(requireUser(good, { ...config, anonKey: undefined })).rejects.toMatchObject(unavailable)
    await expect(requireUser(good, config, offline)).rejects.toMatchObject(unavailable)
    await expect(requireUser(good, config, answering(500, { id: 'user-1' }))).rejects.toMatchObject(unavailable)
    await expect(requireUser(good, config, answering(200, {}))).rejects.toMatchObject(unavailable)
  })
})
