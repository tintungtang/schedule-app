import { Inject, Injectable } from '@nestjs/common';
import {
  ExecutionStatus,
  Prisma,
  ScheduleTask,
  TaskLogLevel,
  TaskStatus,
} from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { getNextCronRun } from '../cron-expression';
import { CreateScheduleTaskDto } from '../dto/create-schedule-task.dto';
import {
  ListScheduleTasksQueryDto,
  ListScheduleTasksSortBy,
} from '../dto/list-schedule-tasks-query.dto';
import { PushScheduleTaskDto } from '../dto/push-schedule-task.dto';
import { UpdateScheduleTaskDto } from '../dto/update-schedule-task.dto';

@Injectable()
export class ScheduleTaskRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  create(data: CreateScheduleTaskDto | PushScheduleTaskDto, scheduleAt?: Date) {
    return this.prisma.scheduleTask.create({
      data: {
        type: data.type,
        payload: data.payload as Prisma.InputJsonValue,
        scheduleAt: this.resolveScheduleAt(data, scheduleAt),
        cronExpr: 'cronExpr' in data ? data.cronExpr : undefined,
        idempotencyKey: data.idempotencyKey,
        maxRetry: data.maxRetry,
        retryDelaySeconds: data.retryDelaySeconds,
        timeoutSeconds: data.timeoutSeconds,
        status: TaskStatus.PENDING,
      },
    });
  }

  async findAll(query: ListScheduleTasksQueryDto = {}) {
    const page = Number(query.page ?? 1);
    const pageSize = Number(query.pageSize ?? 10);
    const where: Prisma.ScheduleTaskWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...this.buildSearchWhere(query.search),
    };
    const orderBy = this.buildOrderBy(
      query.sortBy ?? 'scheduleAt',
      query.sortDirection ?? 'asc',
    );

    const [total, data] = await this.prisma.$transaction([
      this.prisma.scheduleTask.count({ where }),
      this.prisma.scheduleTask.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  findById(id: string) {
    return this.prisma.scheduleTask.findUnique({
      where: { id },
      include: {
        executions: {
          orderBy: [{ startedAt: 'desc' }, { id: 'asc' }],
          include: {
            logs: {
              orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
            },
          },
        },
        logs: {
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        },
      },
    });
  }

  findByIdempotencyKey(idempotencyKey: string) {
    return this.prisma.scheduleTask.findUnique({
      where: { idempotencyKey },
    });
  }

  async findMonitoringSnapshot() {
    const [runningTasks, failedTasks, recentExecutions] =
      await this.prisma.$transaction([
        this.prisma.scheduleTask.findMany({
          where: { status: TaskStatus.RUNNING },
          orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
          include: {
            executions: {
              orderBy: [{ startedAt: 'desc' }, { id: 'asc' }],
              take: 1,
            },
          },
        }),
        this.prisma.scheduleTask.findMany({
          where: { status: TaskStatus.FAILED },
          orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
          take: 10,
          include: {
            executions: {
              orderBy: [{ startedAt: 'desc' }, { id: 'asc' }],
              take: 1,
            },
          },
        }),
        this.prisma.taskExecution.findMany({
          orderBy: [{ startedAt: 'desc' }, { id: 'asc' }],
          take: 10,
          include: {
            task: true,
          },
        }),
      ]);

    return {
      runningTasks,
      failedTasks,
      recentExecutions,
    };
  }

  findDueTasks(now = new Date()) {
    return this.prisma.scheduleTask.findMany({
      where: {
        status: {
          in: [TaskStatus.PENDING],
        },
        scheduleAt: {
          lte: now,
        },
      },
      orderBy: { scheduleAt: 'asc' },
    });
  }

  async promoteDueRetryingTasks(now = new Date()) {
    return this.prisma.scheduleTask.updateMany({
      where: {
        status: TaskStatus.RETRYING,
        scheduleAt: {
          lte: now,
        },
      },
      data: {
        status: TaskStatus.PENDING,
      },
    });
  }

  claimDueTasks(limit: number) {
    return this.prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<{ id: string }[]>`
        SELECT id
        FROM schedule_tasks
        WHERE status = 'PENDING'::"TaskStatus"
          AND schedule_at <= NOW()
        ORDER BY schedule_at ASC, created_at ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      `;

      const claimedTasks: Array<{
        task: ScheduleTask;
        executionId: string;
        correlationId: string;
      }> = [];

      for (const { id } of lockedRows) {
        const task = await tx.scheduleTask.update({
          where: { id },
          data: { status: TaskStatus.RUNNING },
        });
        const execution = await tx.taskExecution.create({
          data: {
            taskId: id,
            status: ExecutionStatus.RUNNING,
            startedAt: new Date(),
          },
        });
        const correlationId = execution.id;

        await tx.taskLog.create({
          data: {
            taskId: id,
            executionId: execution.id,
            correlationId,
            level: TaskLogLevel.INFO,
            message: `Claimed ${task.type} task for execution.`,
          },
        });

        claimedTasks.push({ task, executionId: execution.id, correlationId });
      }

      return claimedTasks;
    });
  }

  update(id: string, data: UpdateScheduleTaskDto) {
    const updateData: Prisma.ScheduleTaskUpdateInput = {
      type: data.type,
      payload: data.payload as Prisma.InputJsonValue | undefined,
      scheduleAt: data.scheduleAt ? new Date(data.scheduleAt) : undefined,
      cronExpr: data.cronExpr,
      idempotencyKey: data.idempotencyKey,
      retryCount: data.retryCount,
      maxRetry: data.maxRetry,
      retryDelaySeconds: data.retryDelaySeconds,
      timeoutSeconds: data.timeoutSeconds,
    };

    return this.prisma.scheduleTask.update({
      where: { id },
      data: updateData,
    });
  }

  updateStatus(id: string, status: TaskStatus) {
    return this.prisma.scheduleTask.update({
      where: { id },
      data: { status },
    });
  }

  completeExecution(input: {
    task: ScheduleTask;
    executionId: string;
    correlationId: string;
    result: Prisma.InputJsonValue;
  }) {
    return this.prisma.$transaction(async (tx) => {
      await tx.taskExecution.update({
        where: { id: input.executionId },
        data: {
          status: ExecutionStatus.SUCCESS,
          finishedAt: new Date(),
          result: input.result,
        },
      });
      const task = await tx.scheduleTask.update({
        where: { id: input.task.id },
        data: input.task.cronExpr
          ? {
              status: TaskStatus.PENDING,
              retryCount: 0,
              scheduleAt: getNextCronRun(input.task.cronExpr),
            }
          : { status: TaskStatus.SUCCESS },
      });
      await tx.taskLog.create({
        data: {
          taskId: input.task.id,
          executionId: input.executionId,
          correlationId: input.correlationId,
          level: TaskLogLevel.INFO,
          message: 'Task execution completed successfully.',
        },
      });

      return task;
    });
  }

  failExecution(input: {
    task: ScheduleTask;
    executionId: string;
    correlationId: string;
    errorCode: string;
    errorMessage: string;
    executionStatus?: ExecutionStatus;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const nextRetryCount = input.task.retryCount + 1;
      const shouldRetry = input.task.retryCount < input.task.maxRetry;
      const nextStatus = shouldRetry ? TaskStatus.RETRYING : TaskStatus.FAILED;
      const retryDelayMs = input.task.retryDelaySeconds * 1000;

      await tx.taskExecution.update({
        where: { id: input.executionId },
        data: {
          status: input.executionStatus ?? ExecutionStatus.FAILED,
          finishedAt: new Date(),
          errorCode: input.errorCode,
          errorMessage: input.errorMessage,
        },
      });

      const task = await tx.scheduleTask.update({
        where: { id: input.task.id },
        data: {
          status: nextStatus,
          retryCount: nextRetryCount,
          scheduleAt: shouldRetry
            ? new Date(Date.now() + retryDelayMs)
            : undefined,
        },
      });

      await tx.taskLog.create({
        data: {
          taskId: input.task.id,
          executionId: input.executionId,
          correlationId: input.correlationId,
          level: shouldRetry ? TaskLogLevel.WARN : TaskLogLevel.ERROR,
          message: shouldRetry
            ? `Task execution failed; retry ${nextRetryCount}/${input.task.maxRetry} scheduled.`
            : 'Task execution failed; max retry reached.',
        },
      });

      return task;
    });
  }

  delete(id: string) {
    return this.prisma.scheduleTask.delete({
      where: { id },
    });
  }

  private resolveScheduleAt(
    data: CreateScheduleTaskDto | PushScheduleTaskDto,
    scheduleAt?: Date,
  ) {
    if (scheduleAt) {
      return scheduleAt;
    }

    if ('scheduleAt' in data && data.scheduleAt) {
      return new Date(data.scheduleAt);
    }

    if ('cronExpr' in data && data.cronExpr) {
      return getNextCronRun(data.cronExpr);
    }

    return undefined;
  }

  private buildSearchWhere(search?: string): Prisma.ScheduleTaskWhereInput {
    const term = search?.trim();

    if (!term) {
      return {};
    }

    return {
      OR: [
        { id: { contains: term, mode: 'insensitive' } },
        { idempotencyKey: { contains: term, mode: 'insensitive' } },
        { cronExpr: { contains: term, mode: 'insensitive' } },
      ],
    };
  }

  private buildOrderBy(
    sortBy: ListScheduleTasksSortBy,
    sortDirection: Prisma.SortOrder,
  ): Prisma.ScheduleTaskOrderByWithRelationInput[] {
    const primary = { [sortBy]: sortDirection };

    if (sortBy === 'createdAt') {
      return [primary, { id: 'asc' }];
    }

    return [primary, { createdAt: 'desc' }, { id: 'asc' }];
  }
}
