import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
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
} from '@nestjs/swagger';

import { ApiResponseDto } from './dto/api-response.dto';
import { CreateScheduleTaskDto } from './dto/create-schedule-task.dto';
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
    type: ApiResponseDto,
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
    type: ApiResponseDto,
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
    type: ApiResponseDto,
  })
  async findAll() {
    return this.success(await this.tasksService.findAll());
  }

  @Get(':id')
  @ApiOkResponse({
    description: 'Schedule task returned.',
    type: ApiResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Schedule task not found.' })
  async findOne(@Param('id') id: string) {
    return this.success(await this.tasksService.findOne(id));
  }

  @Patch(':id/cancel')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'Schedule task canceled.',
    type: ApiResponseDto,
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
