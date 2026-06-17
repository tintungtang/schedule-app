import { ApiPropertyOptional } from '@nestjs/swagger';
import { TaskStatus, TaskType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class ListScheduleTasksQueryDto {
  @ApiPropertyOptional({ type: Number, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ type: Number, default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 10;

  @ApiPropertyOptional({ type: String, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: TaskStatus })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskType })
  @IsOptional()
  @IsEnum(TaskType)
  type?: TaskType;

  @ApiPropertyOptional({
    enum: ['id', 'type', 'status', 'scheduleAt', 'retryCount', 'createdAt'],
    default: 'scheduleAt',
  })
  @IsOptional()
  @IsIn(['id', 'type', 'status', 'scheduleAt', 'retryCount', 'createdAt'])
  sortBy?: ListScheduleTasksSortBy = 'scheduleAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDirection?: 'asc' | 'desc' = 'asc';
}

export type ListScheduleTasksSortBy =
  | 'id'
  | 'type'
  | 'status'
  | 'scheduleAt'
  | 'retryCount'
  | 'createdAt';
