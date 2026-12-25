import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import * as dotenv from 'dotenv';
import { json, urlencoded } from 'express';

dotenv.config();

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    logger: ['log', 'error', 'warn', 'debug'],
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  app.use(json({ limit: '64kb' }));
  app.use(urlencoded({ extended: false, limit: '16kb' }));

  // Global validation pipe — strips unknown properties, transforms payloads
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Swagger / OpenAPI
  const config = new DocumentBuilder()
    .setTitle('NestForge API')
    .setDescription(
      'AI-powered NestJS module generator. POST a plain-English spec, receive a complete, runnable NestJS module.',
    )
    .setVersion('0.1.0')
    .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'X-API-Key')
    .addTag('generation', 'Module generation endpoints')
    .addTag('history', 'Generation history endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = process.env.PORT || 3001;
  await app.listen(port);

  console.log(`
╔══════════════════════════════════════════╗
║         🔨 NestForge API v0.1.0         ║
╠══════════════════════════════════════════╣
║  REST:    http://localhost:${port}         ║
║  Swagger: http://localhost:${port}/api/docs ║
╚══════════════════════════════════════════╝
  `);
}

bootstrap();
