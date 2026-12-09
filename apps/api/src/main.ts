/**
 * API entry point.
 *
 * Boot order matters and is deliberate:
 * 1. Configuration is validated before anything else (fail fast).
 * 2. Fastify adapter with a request-id hook — every request gets an id,
 *    echoed as the `X-Request-Id` response header for log correlation.
 * 3. CORS from the allow-list in configuration (never a wildcard).
 * 4. Global validation pipe — all input is validated, DTOs included.
 * 5. Global exception filter and response-envelope interceptor, so every
 *    response has one of the two documented envelope shapes.
 * 6. Swagger at /docs (the contract source the drift test checks against).
 */
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { AppModule } from './app.module';
import type { AppConfig } from './config/app.config';
import { EnvelopeInterceptor } from './common/envelope/envelope.interceptor';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: true }),
  );
  const config = app.get(ConfigService<AppConfig>);

  // Request correlation: Fastify generates a request id; echo it so clients
  // and logs can refer to the same request.
  const fastify = app.getHttpAdapter().getInstance();
  fastify.addHook('onRequest', (request: FastifyRequest, reply, done) => {
    void reply.header('x-request-id', request.id);
    done();
  });

  app.enableCors({
    origin: config.getOrThrow('CORS_ORIGINS', { infer: true }),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new EnvelopeInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Kyro API')
    .setDescription(
      'Kyro — a participation-first social network. Versioned REST API (see docs/API.md).',
    )
    .setVersion('1.0')
    .addTag('health', 'Liveness and readiness probes')
    .addTag('api', 'API information')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = config.getOrThrow('PORT', { infer: true });
  await app.listen(port, '0.0.0.0');
  logger.log(`Kyro API listening on port ${port}`);
  logger.log(`Swagger documentation available at http://localhost:${port}/docs`);
}

void bootstrap();
