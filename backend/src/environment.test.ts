import { describe, expect, it } from 'vitest'
import { readDeployInfo } from './environment.js'

describe('readDeployInfo', () => {
  it('reads a production deployment and shortens the commit to 7 characters', () => {
    expect(
      readDeployInfo({
        VERCEL_ENV: 'production',
        VERCEL_GIT_COMMIT_SHA: 'd1ab0d2c4e5f60718293a4b5c6d7e8f901234567',
        VERCEL_GIT_COMMIT_REF: 'main',
      }),
    ).toEqual({ environment: 'production', commit: 'd1ab0d2', branch: 'main' })
  })

  it('reads a preview deployment of a branch', () => {
    expect(
      readDeployInfo({ VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_SHA: 'abcdef0123', VERCEL_GIT_COMMIT_REF: 'dev' }),
    ).toEqual({ environment: 'preview', commit: 'abcdef0', branch: 'dev' })
  })

  it('treats a local run with no Vercel variables as development', () => {
    expect(readDeployInfo({})).toEqual({ environment: 'development', commit: null, branch: null })
  })

  it('treats an unknown environment name as development', () => {
    expect(readDeployInfo({ VERCEL_ENV: 'staging' }).environment).toBe('development')
  })

  it('treats empty commit and branch values as missing', () => {
    expect(readDeployInfo({ VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_SHA: ' ', VERCEL_GIT_COMMIT_REF: '' })).toEqual({
      environment: 'preview',
      commit: null,
      branch: null,
    })
  })
})
