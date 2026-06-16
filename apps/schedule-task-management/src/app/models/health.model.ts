export type HealthStatus = 'ok';

export type ReadyStatus = 'ready' | 'not_ready';

export type DependencyStatus = 'up' | 'down';

export interface HealthResponse {
  status: HealthStatus;
  timestamp: string;
}

export interface ReadyResponse {
  status: ReadyStatus;
  dependencies: {
    database: DependencyStatus;
  };
  timestamp: string;
}

export type HealthCheckResponse = HealthResponse;

export type ReadinessCheckResponse = ReadyResponse;
