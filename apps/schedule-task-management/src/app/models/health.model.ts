import {
  HealthResponseDtoStatusEnum,
  type HealthResponseDto,
  ReadyResponseDtoDependenciesDatabaseEnum,
  ReadyResponseDtoStatusEnum,
  type ReadyResponseDto,
} from '../api/generated';

export const HealthStatus = HealthResponseDtoStatusEnum;
export type HealthStatus = `${HealthResponseDtoStatusEnum}`;

export const ReadyStatus = ReadyResponseDtoStatusEnum;
export type ReadyStatus = `${ReadyResponseDtoStatusEnum}`;

export const DependencyStatus = ReadyResponseDtoDependenciesDatabaseEnum;
export type DependencyStatus = `${ReadyResponseDtoDependenciesDatabaseEnum}`;

export type HealthResponse = Omit<HealthResponseDto, 'status'> & {
  status: HealthStatus;
};

export type ReadyResponse = Omit<ReadyResponseDto, 'status'> & {
  status: ReadyStatus;
};

export type HealthCheckResponse = HealthResponse;

export type ReadinessCheckResponse = ReadyResponse;
