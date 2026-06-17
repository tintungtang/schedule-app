import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ enum: ['ok'], example: 'ok' })
  status!: 'ok';

  @ApiProperty({ type: String, example: '2026-07-01T09:00:00.000Z' })
  timestamp!: string;
}

export class ReadyResponseDto {
  @ApiProperty({ enum: ['ready', 'not_ready'], example: 'ready' })
  status!: 'ready' | 'not_ready';

  @ApiProperty({
    type: 'object',
    properties: {
      database: { enum: ['up', 'down'], example: 'up' },
    },
    required: ['database'],
  })
  dependencies!: {
    database: 'up' | 'down';
  };

  @ApiProperty({ type: String, example: '2026-07-01T09:00:00.000Z' })
  timestamp!: string;
}
