import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from '../apps/api/src/app/app.module';

const outputPath = resolve(process.argv[2] ?? 'tmp/openapi.json');

async function createSwaggerDocument(app: INestApplication) {
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Schedule Task API')
    .setDescription('Backend API for managing scheduled tasks.')
    .setVersion('1.0')
    .addServer('/api')
    .addTag('health')
    .addTag('schedules')
    .build();

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  return SwaggerModule.createDocument(app, swaggerConfig, {
    ignoreGlobalPrefix: true,
    operationIdFactory: (_controllerKey, methodKey) => methodKey,
  });
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });

  try {
    const document = await createSwaggerDocument(app);
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(document, null, 2)}\n`);
  } finally {
    await app.close();
  }
}

void main();
