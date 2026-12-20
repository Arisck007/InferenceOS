export type DeployEnvironment = 'production' | 'preview' | 'development'

export interface DeployInfo {
  environment: DeployEnvironment
  /** Short Git commit of the deployment, or null when running locally. */
  commit: string | null
  /** Git branch of the deployment, or null when running locally. */
  branch: string | null
}

type Env = Readonly<Record<string, string | undefined>>

const ENVIRONMENTS: readonly DeployEnvironment[] = ['production', 'preview', 'development']

/** Reads the deployment details Vercel sets on every function. */
export function readDeployInfo(env: Env): DeployInfo {
  const raw = env.VERCEL_ENV
  const environment = ENVIRONMENTS.find((name) => name === raw) ?? 'development'
  const sha = env.VERCEL_GIT_COMMIT_SHA?.trim()
  const branch = env.VERCEL_GIT_COMMIT_REF?.trim()
  return {
    environment,
    commit: sha ? sha.slice(0, 7) : null,
    branch: branch ? branch : null,
  }
}
