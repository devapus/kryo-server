/**
 * Shared test bootstrap for HTTP integration tests.
 *
 * Builds the real NestJS application with the Fastify adapter and the same
 * global pipes, filters and interceptors as `src/main.ts`, so Supertest
 * exercises the exact behaviour the production process serves. Tests that
 * need a failing dependency override the provider (see health.e2e.spec.ts)
 * instead of stopping a real service mid-suite.
 */
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { TestingModule, TestingModuleBuilder } from '@nestjs/testing';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { AppModule } from '../src/app.module';
import { EnvelopeInterceptor } from '../src/common/envelope/envelope.interceptor';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter';

export async function createTestApp(
  overrides?: (builder: TestingModuleBuilder) => void,
): Promise<NestFastifyApplication> {
  const moduleBuilder = Test.createTestingModule({ imports: [AppModule] });
  if (overrides) {
    overrides(moduleBuilder);
  }
  const moduleFixture: TestingModule = await moduleBuilder.compile();
  const app = moduleFixture.createNestApplication<NestFastifyApplication>(new FastifyAdapter());

  // Request correlation, mirroring src/main.ts boot step 2: every request
  // gets an id, echoed as the `X-Request-Id` response header. The health
  // e2e test asserts the header matches `meta.requestId`, so the test
  // bootstrap must register the same hook as production.
  const fastify = app.getHttpAdapter().getInstance();
  fastify.addHook('onRequest', (request: FastifyRequest, reply, done) => {
    void reply.header('x-request-id', request.id);
    done();
  });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new EnvelopeInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Kyro API')
    .setDescription('Kyro — a participation-first social network.')
    .setVersion('1.0')
    .addTag('health')
    .addTag('api')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}
