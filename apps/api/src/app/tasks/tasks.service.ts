import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TaskStatus } from '@prisma/client';

import { CreateScheduleTaskDto } from './dto/create-schedule-task.dto';
import { PushScheduleTaskDto } from './dto/push-schedule-task.dto';
import { UpdateScheduleTaskDto } from './dto/update-schedule-task.dto';
import { ScheduleTaskRepository } from './repositories/schedule-task.repository';

@Injectable()
export class TasksService {
  constructor(
    private readonly scheduleTaskRepository: ScheduleTaskRepository,
  ) {}

  async create(createTaskDto: CreateScheduleTaskDto) {
    if (!createTaskDto.scheduleAt && !createTaskDto.cronExpr) {
      throw new BadRequestException(
        'Either scheduleAt or cronExpr must be provided.',
      );
    }

    return this.createIdempotently(createTaskDto);
  }

  push(pushTaskDto: PushScheduleTaskDto) {
    return this.createIdempotently(pushTaskDto, new Date());
  }

  findAll() {
    return this.scheduleTaskRepository.findAll();
  }

  async findOne(id: string) {
    const task = await this.scheduleTaskRepository.findById(id);

    if (!task) {
      throw new NotFoundException(`Schedule task ${id} was not found.`);
    }

    return task;
  }

  async update(id: string, updateTaskDto: UpdateScheduleTaskDto) {
    await this.findOne(id);

    return this.scheduleTaskRepository.update(id, updateTaskDto);
  }

  async cancel(id: string) {
    const task = await this.findOne(id);

    if (task.status === TaskStatus.CANCELED) {
      return task;
    }

    if (
      task.status === TaskStatus.SUCCESS ||
      task.status === TaskStatus.FAILED
    ) {
      throw new ConflictException(
        `Schedule task ${id} cannot be canceled from ${task.status}.`,
      );
    }

    return this.scheduleTaskRepository.updateStatus(id, TaskStatus.CANCELED);
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.scheduleTaskRepository.delete(id);
  }

  private async createIdempotently(
    taskDto: CreateScheduleTaskDto | PushScheduleTaskDto,
    scheduleAt?: Date,
  ) {
    if (taskDto.idempotencyKey) {
      const existing = await this.scheduleTaskRepository.findByIdempotencyKey(
        taskDto.idempotencyKey,
      );

      if (existing) {
        return { task: existing, idempotentReplay: true };
      }
    }

    try {
      const task = await this.scheduleTaskRepository.create(
        taskDto,
        scheduleAt,
      );

      return { task, idempotentReplay: false };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        taskDto.idempotencyKey
      ) {
        const task = await this.scheduleTaskRepository.findByIdempotencyKey(
          taskDto.idempotencyKey,
        );

        if (task) {
          return { task, idempotentReplay: true };
        }
      }

      throw error;
    }
  }
}
