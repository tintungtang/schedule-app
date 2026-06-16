import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiResponseDto<T> {
  @ApiProperty()
  success!: boolean;

  @ApiPropertyOptional()
  data?: T;

  @ApiPropertyOptional()
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };

  @ApiPropertyOptional()
  meta?: Record<string, unknown>;

  @ApiPropertyOptional()
  correlationId?: string;
}
