import type { DeployInfo } from './environment.js'

export const SERVICE_NAME = 'inferenceos-backend'

export interface HealthReport extends DeployInfo {
  status: 'ok'
  service: typeof SERVICE_NAME
  /** Server time of the response, ISO 8601 in UTC. */
  time: string
}

export function healthReport(info: DeployInfo, now: Date): HealthReport {
  return {
    status: 'ok',
    service: SERVICE_NAME,
    environment: info.environment,
    commit: info.commit,
    branch: info.branch,
    time: now.toISOString(),
  }
}
