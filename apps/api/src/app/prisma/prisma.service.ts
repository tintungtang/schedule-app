import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';

import { buildDatabaseUrl, DatabaseConfig } from '../config/database.config';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(@Inject(ConfigService) configService: ConfigService) {
    const database = configService.getOrThrow<DatabaseConfig>('database');

    super({
      datasources: {
        db: {
          url: buildDatabaseUrl(database),
        },
      },
    });
  }

  async onModuleInit() {
    await this.waitForDatabase();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  private async waitForDatabase() {
    const maxAttempts = 30;
    const retryDelayMs = 2000;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.$connect();
        return;
      } catch (error) {
        lastError = error;

        if (attempt === maxAttempts) {
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }

    throw lastError;
  }
}
