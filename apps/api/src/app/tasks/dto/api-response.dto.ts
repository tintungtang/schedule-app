import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiResponseDto<T> {
  @ApiProperty({ type: Boolean })
  success!: boolean;

  @ApiPropertyOptional({ type: Object })
  data?: T;

  @ApiPropertyOptional({ type: Object })
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };

  @ApiPropertyOptional({ type: Object })
  meta?: Record<string, unknown>;

  @ApiPropertyOptional({ type: String })
  correlationId?: string;
}
