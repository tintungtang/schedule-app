import { PartialType } from '@nestjs/swagger';

import { CreateScheduleTaskDto } from './create-schedule-task.dto';

export class UpdateScheduleTaskDto extends PartialType(CreateScheduleTaskDto) {}
