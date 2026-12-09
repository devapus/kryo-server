/**
 * Contract drift check (plan E3).
 *
 * Fails if the live Swagger document and `packages/contracts` disagree:
 * every endpoint in the contract catalogue must exist in Swagger with the
 * same method, and Swagger must not expose any endpoint the catalogue does
 * not list. This is what stops the API and its clients drifting
 * apart silently as endpoints are added per milestone.
 */
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ENDPOINTS } from '@kyro/contracts';
import { createTestApp } from './test-app';

interface SwaggerDocument {
  paths: Record<string, Record<string, unknown>>;
}

describe('Contract drift check', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('Swagger exposes exactly the endpoints in packages/contracts', async () => {
    const response = await request(app.getHttpServer()).get('/docs-json').expect(200);
    const document = response.body as SwaggerDocument;
    const swaggerPaths = new Set<string>();
    for (const [path, methods] of Object.entries(document.paths)) {
      for (const method of Object.keys(methods)) {
        swaggerPaths.add(`${method.toUpperCase()} ${path}`);
      }
    }

    for (const endpoint of ENDPOINTS) {
      expect(swaggerPaths.has(`${endpoint.method} ${endpoint.path}`)).toBe(true);
    }

    const contractPaths = new Set(ENDPOINTS.map((e) => `${e.method} ${e.path}`));
    for (const swaggerPath of swaggerPaths) {
      expect(contractPaths.has(swaggerPath)).toBe(true);
    }
    expect(swaggerPaths.size).toBe(ENDPOINTS.length);
  });
});
