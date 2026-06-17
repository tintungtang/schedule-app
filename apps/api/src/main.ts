import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { CorrelationIdInterceptor } from './app/common/correlation-id.interceptor';
import { RequestContextService } from './app/common/request-context.service';
import { StructuredLogger } from './app/common/structured-logger.service';
import { HttpExceptionFilter } from './app/http-exception.filter';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const logger = new StructuredLogger();
  const app = await NestFactory.create(AppModule, { logger });
  const configService = app.get(ConfigService);
  const requestContext = app.get(RequestContextService);
  const globalPrefix = configService.get<string>('APP_GLOBAL_PREFIX', 'api');
  const port = resolvePort(configService);
  const host = configService.get<string>('HOST', '0.0.0.0');

  app.setGlobalPrefix(globalPrefix, {
    exclude: [
      { path: 'health', method: RequestMethod.GET },
      { path: 'ready', method: RequestMethod.GET },
    ],
  });
  app.enableCors();
  app.useGlobalFilters(new HttpExceptionFilter(requestContext));
  app.useGlobalInterceptors(new CorrelationIdInterceptor(requestContext));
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
    .addServer(`/${globalPrefix}`)
    .addTag('health')
    .addTag('schedules')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig, {
    ignoreGlobalPrefix: true,
    operationIdFactory: (_controllerKey, methodKey) => methodKey,
  });
  SwaggerModule.setup(`${globalPrefix}/docs`, app, swaggerDocument);

  await app.listen(port, host);
  logger.log(`API ready at http://${host}:${port}/${globalPrefix}`);
  logger.log(`Swagger docs ready at http://${host}:${port}/${globalPrefix}/docs`);
}

void bootstrap();

function resolvePort(configService: ConfigService): number {
  const configuredPort =
    configService.get<string>('API_PORT') ?? configService.get<string>('PORT');
  const port = configuredPort === undefined ? 3333 : Number(configuredPort);

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('API_PORT or PORT must be a valid TCP port number.');
  }

  return port;
}
