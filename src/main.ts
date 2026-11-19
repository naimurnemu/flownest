import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  const configService = app.get(ConfigService);
  
  app.setGlobalPrefix('api/v1');

  await app.listen(configService.get<number>('PORT') ?? 5000);
}

await bootstrap();
