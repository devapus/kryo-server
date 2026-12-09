/**
 * Global response-envelope interceptor.
 *
 * Wraps every successful controller result in the success envelope
 * (`{ data, meta: { requestId } }`). The request id comes from Fastify's
 * built-in request id, which `main.ts` also echoes as the `X-Request-Id`
 * response header, so a client can correlate a response with a server log
 * line using either value.
 */
import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { buildSuccessEnvelope } from './envelope';

@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest() as { id?: string };
    const requestId = request.id ?? 'unknown';
    return next.handle().pipe(map((data: unknown) => buildSuccessEnvelope(data, requestId)));
  }
}
