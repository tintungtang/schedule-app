export * from './health.api';
import { HealthApi } from './health.api';
export * from './schedules.api';
import { SchedulesApi } from './schedules.api';
export const APIS = [HealthApi, SchedulesApi];
