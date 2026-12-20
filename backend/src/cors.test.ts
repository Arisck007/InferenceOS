import { describe, expect, it } from 'vitest'
import { DEFAULT_ALLOWED_ORIGINS, corsHeaders, isAllowedOrigin, parseAllowedOrigins } from './cors.js'

const PREVIEWS = 'https://inferenceos-frontend-*-class-task1.vercel.app'

describe('parseAllowedOrigins', () => {
  it('splits a comma-separated list, trimming spaces and trailing slashes', () => {
    expect(parseAllowedOrigins(' https://a.example.com/ ,http://localhost:5173')).toEqual([
      'https://a.example.com',
      'http://localhost:5173',
    ])
  })

  it('falls back to the local frontend when the variable is missing or empty', () => {
    expect(parseAllowedOrigins(undefined)).toEqual(['http://localhost:5173'])
    expect(parseAllowedOrigins(' , ')).toEqual(['http://localhost:5173'])
    expect(DEFAULT_ALLOWED_ORIGINS).toEqual(['http://localhost:5173'])
  })
})

describe('isAllowedOrigin', () => {
  const allowed = ['https://inferenceos-frontend.vercel.app', PREVIEWS]

  it('accepts an exact origin', () => {
    expect(isAllowedOrigin('https://inferenceos-frontend.vercel.app', allowed)).toBe(true)
  })

  it('accepts a preview address that matches the pattern', () => {
    expect(isAllowedOrigin('https://inferenceos-frontend-git-dev-class-task1.vercel.app', allowed)).toBe(true)
    expect(isAllowedOrigin('https://inferenceos-frontend-7l0jk4f7s-class-task1.vercel.app', allowed)).toBe(true)
  })

  it('rejects other projects, other teams and look-alike domains', () => {
    expect(isAllowedOrigin('https://inferenceos-backend-git-dev-class-task1.vercel.app', allowed)).toBe(false)
    expect(isAllowedOrigin('https://inferenceos-frontend-git-dev-other-team.vercel.app', allowed)).toBe(false)
    expect(isAllowedOrigin('https://inferenceos-frontend.vercel.app.evil.example', allowed)).toBe(false)
    expect(isAllowedOrigin('http://inferenceos-frontend.vercel.app', allowed)).toBe(false)
  })

  it('does not let "*" match a dot, so a pattern cannot reach another domain', () => {
    expect(isAllowedOrigin('https://inferenceos-frontend-a.evil.example-class-task1.vercel.app', allowed)).toBe(false)
  })

  it('rejects a missing origin', () => {
    expect(isAllowedOrigin(null, allowed)).toBe(false)
  })
})

describe('corsHeaders', () => {
  const allowed = ['http://localhost:5173']

  it('echoes an allowed origin with the methods, headers and cache time', () => {
    expect(corsHeaders('http://localhost:5173', allowed)).toEqual({
      Vary: 'Origin',
      'Access-Control-Allow-Origin': 'http://localhost:5173',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '600',
    })
  })

  it('sends only Vary for an origin that is not allowed, or for no origin', () => {
    expect(corsHeaders('https://evil.example', allowed)).toEqual({ Vary: 'Origin' })
    expect(corsHeaders(null, allowed)).toEqual({ Vary: 'Origin' })
  })
})
