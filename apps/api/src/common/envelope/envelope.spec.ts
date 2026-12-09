import { describe, expect, it } from 'vitest';
import { of } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import type { ExecutionContext } from '@nestjs/common';
import { buildErrorEnvelope, buildSuccessEnvelope, errorCodeForStatus } from './envelope';
import { EnvelopeInterceptor } from './envelope.interceptor';

describe('response envelope', () => {
  it('builds the success shape with request id and optional page metadata', () => {
    const envelope = buildSuccessEnvelope({ ok: true }, 'req-123', {
      nextCursor: 'abc',
      limit: 20,
    });
    expect(envelope).toEqual({
      data: { ok: true },
      meta: { requestId: 'req-123', page: { nextCursor: 'abc', limit: 20 } },
    });
  });

  it('builds the failure shape with code, message and request id', () => {
    const envelope = buildErrorEnvelope('NOT_FOUND', 'No such loop', 'req-456', [
      { field: 'id', message: 'unknown id' },
    ]);
    expect(envelope.error.code).toBe('NOT_FOUND');
    expect(envelope.error.requestId).toBe('req-456');
    expect(envelope.error.details).toHaveLength(1);
  });

  it('maps HTTP statuses to public error codes', () => {
    expect(errorCodeForStatus(400)).toBe('VALIDATION_ERROR');
    expect(errorCodeForStatus(401)).toBe('UNAUTHORIZED');
    expect(errorCodeForStatus(403)).toBe('FORBIDDEN');
    expect(errorCodeForStatus(404)).toBe('NOT_FOUND');
    expect(errorCodeForStatus(409)).toBe('CONFLICT');
    expect(errorCodeForStatus(429)).toBe('RATE_LIMITED');
    expect(errorCodeForStatus(500)).toBe('INTERNAL_ERROR');
    expect(errorCodeForStatus(503)).toBe('INTERNAL_ERROR');
  });

  it('EnvelopeInterceptor wraps a controller result in the success envelope', async () => {
    const interceptor = new EnvelopeInterceptor();
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ id: 'req-789' }),
      }),
    } as unknown as ExecutionContext;
    const result = await firstValueFrom(
      interceptor.intercept(context, { handle: () => of({ ok: true }) }),
    );
    expect(result).toEqual({
      data: { ok: true },
      meta: { requestId: 'req-789' },
    });
  });
});
