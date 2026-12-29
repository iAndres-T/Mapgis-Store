import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppConfig } from '@common/config';
import { AppLoggerService } from '@common/logger';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const configService = app.get(ConfigService);
  const logger = app.get(AppLoggerService);
  const { port } = configService.getOrThrow<AppConfig>('app');

  await app.listen(port);
  logger.log(
    `Aplicación escuchando en http://localhost:${port}/api`,
    'Bootstrap',
  );
}

void bootstrap();
