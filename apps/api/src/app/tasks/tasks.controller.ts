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
  ApiExtraModels,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';

import { ApiResponseDto } from './dto/api-response.dto';
import { CreateScheduleTaskDto } from './dto/create-schedule-task.dto';
import { ListScheduleTasksQueryDto } from './dto/list-schedule-tasks-query.dto';
import { PushScheduleTaskDto } from './dto/push-schedule-task.dto';
import { ScheduleTaskResponseDto } from './dto/schedule-task-response.dto';
import { TasksService } from './tasks.service';

@ApiTags('schedules')
@ApiExtraModels(ApiResponseDto, ScheduleTaskResponseDto)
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
    schema: scheduleTaskEnvelopeSchema({
      idempotentReplay: { type: 'boolean' },
    }),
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
    schema: scheduleTaskEnvelopeSchema({
      idempotentReplay: { type: 'boolean' },
    }),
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
    schema: scheduleTaskListEnvelopeSchema(),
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
  })
  async monitoring() {
    return this.success(await this.tasksService.monitoringSnapshot());
  }

  @Get(':id')
  @ApiOkResponse({
    description: 'Schedule task returned.',
    schema: scheduleTaskEnvelopeSchema(),
  })
  @ApiNotFoundResponse({ description: 'Schedule task not found.' })
  async findOne(@Param('id') id: string) {
    return this.success(await this.tasksService.findOne(id));
  }

  @Patch(':id/cancel')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'Schedule task canceled.',
    schema: scheduleTaskEnvelopeSchema(),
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

function scheduleTaskEnvelopeSchema(metaProperties?: Record<string, unknown>) {
  return {
    allOf: [
      { $ref: getSchemaPath(ApiResponseDto) },
      {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { $ref: getSchemaPath(ScheduleTaskResponseDto) },
          ...(metaProperties
            ? {
                meta: {
                  type: 'object',
                  properties: metaProperties,
                },
              }
            : {}),
          correlationId: {
            type: 'string',
            example: 'f94b52de-9cb7-489c-aa91-8d65555dffef',
          },
        },
      },
    ],
  };
}

function scheduleTaskListEnvelopeSchema() {
  return {
    allOf: [
      { $ref: getSchemaPath(ApiResponseDto) },
      {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(ScheduleTaskResponseDto) },
          },
          meta: {
            type: 'object',
            properties: {
              pagination: {
                type: 'object',
                properties: {
                  page: { type: 'number', example: 1 },
                  pageSize: { type: 'number', example: 10 },
                  total: { type: 'number', example: 42 },
                  totalPages: { type: 'number', example: 5 },
                },
              },
            },
          },
          correlationId: {
            type: 'string',
            example: 'f94b52de-9cb7-489c-aa91-8d65555dffef',
          },
        },
      },
    ],
  };
}
