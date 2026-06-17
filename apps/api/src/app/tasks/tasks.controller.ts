import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ApiResponseDto } from './dto/api-response.dto';
import { CreateScheduleTaskDto } from './dto/create-schedule-task.dto';
import { ListScheduleTasksQueryDto } from './dto/list-schedule-tasks-query.dto';
import { PushScheduleTaskDto } from './dto/push-schedule-task.dto';
import {
  IdempotentScheduleTaskEnvelopeDto,
  MonitoringSnapshotEnvelopeDto,
  ScheduleTaskEnvelopeDto,
  ScheduleTaskListEnvelopeDto,
} from './dto/schedule-task-envelope.dto';
import { TasksService } from './tasks.service';

@ApiTags('schedules')
@Controller('schedules')
export class TasksController {
  constructor(
    @Inject(TasksService) private readonly tasksService: TasksService,
  ) {}

  @Post()
  @ApiBody({ type: CreateScheduleTaskDto })
  @ApiCreatedResponse({
    description:
      'Schedule task created, or existing task returned for a matching idempotency key.',
    type: IdempotentScheduleTaskEnvelopeDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid request body.' })
  async create(@Body() createTaskDto: CreateScheduleTaskDto) {
    const result = await this.tasksService.create(createTaskDto);

    return this.success(result.task, {
      idempotentReplay: result.idempotentReplay,
    });
  }

  @Post('push')
  @ApiBody({ type: PushScheduleTaskDto })
  @ApiCreatedResponse({
    description:
      'Immediate schedule task created, or existing task returned for a matching idempotency key.',
    type: IdempotentScheduleTaskEnvelopeDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid request body.' })
  async push(@Body() pushTaskDto: PushScheduleTaskDto) {
    const result = await this.tasksService.push(pushTaskDto);

    return this.success(result.task, {
      idempotentReplay: result.idempotentReplay,
    });
  }

  @Get()
  @ApiOkResponse({
    description: 'Schedule tasks returned.',
    type: ScheduleTaskListEnvelopeDto,
  })
  async findAll(@Query() query: ListScheduleTasksQueryDto) {
    const result = await this.tasksService.findAll(query);

    return this.success(result.data, {
      pagination: result.pagination,
    });
  }

  @Get('monitoring')
  @ApiOkResponse({
    description: 'Schedule task monitoring snapshot returned.',
    type: MonitoringSnapshotEnvelopeDto,
  })
  async monitoring() {
    return this.success(await this.tasksService.monitoringSnapshot());
  }

  @Get(':id')
  @ApiOkResponse({
    description: 'Schedule task returned.',
    type: ScheduleTaskEnvelopeDto,
  })
  @ApiNotFoundResponse({ description: 'Schedule task not found.' })
  async findOne(@Param('id') id: string) {
    return this.success(await this.tasksService.findOne(id));
  }

  @Patch(':id/cancel')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'Schedule task canceled.',
    type: ScheduleTaskEnvelopeDto,
  })
  @ApiBadRequestResponse({ description: 'Schedule task cannot be canceled.' })
  @ApiConflictResponse({ description: 'Schedule task is already terminal.' })
  @ApiNotFoundResponse({ description: 'Schedule task not found.' })
  async cancel(@Param('id') id: string) {
    return this.success(await this.tasksService.cancel(id));
  }

  private success<T>(
    data: T,
    meta?: Record<string, unknown>,
  ): ApiResponseDto<T> {
    return {
      success: true,
      data,
      ...(meta ? { meta } : {}),
    };
  }
}
