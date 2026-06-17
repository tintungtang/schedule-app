import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

import { CorrelationIdMiddleware } from './common/correlation-id.middleware';
import {
  databaseConfig,
  validateDatabaseEnvironment,
} from './config/database.config';
import { RequestContextService } from './common/request-context.service';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { TasksModule } from './tasks/tasks.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        '.env.local',
        `.env.${process.env.NODE_ENV ?? 'development'}`,
        '.env',
      ],
      load: [databaseConfig],
      validate: validateDatabaseEnvironment,
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    HealthModule,
    TasksModule,
  ],
  providers: [RequestContextService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
