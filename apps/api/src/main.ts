import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { HttpExceptionFilter } from './app/http-exception.filter';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const globalPrefix = configService.get<string>('APP_GLOBAL_PREFIX', 'api');
  const port = configService.get<number>('PORT', 3333);
  const host = configService.get<string>('HOST', '0.0.0.0');

  app.setGlobalPrefix(globalPrefix);
  app.enableCors();
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Schedule Task API')
    .setDescription('Backend API for managing scheduled tasks.')
    .setVersion('1.0')
    .addTag('health')
    .addTag('tasks')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument);

  await app.listen(port, host);
  Logger.log(`API ready at http://${host}:${port}/${globalPrefix}`);
  Logger.log(`Swagger docs ready at http://${host}:${port}/docs`);
}

void bootstrap();
