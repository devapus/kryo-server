/**
 * Global exception filter.
 *
 * Converts every thrown error into the failure envelope
 * (`{ error: { code, message, details?, requestId } }`) and logs the
 * failure with its request id. Two cases are handled deliberately:
 *
 * - `ReadinessNotReadyException`: a readiness probe that found a dependency
 *   down. This is not an application error, so it returns the readiness
 *   payload as a *success-shaped* body with HTTP 503, letting load
 *   balancers and clients distinguish "unhealthy" from "broken".
 * - Validation failures from the global ValidationPipe: the individual
 *   constraint messages are exposed as `details` with a best-effort field
 *   name, so clients can highlight the offending input.
 *
 * Anything that is not an HttpException is treated as an internal error and
 * its detail is never leaked to the client.
 */
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { buildErrorEnvelope, buildSuccessEnvelope, errorCodeForStatus } from '../envelope/envelope';
import { ReadinessNotReadyException } from '../../health/readiness.exception';

interface ValidationErrorBody {
  message?: unknown;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();
    const requestId = request.id ?? 'unknown';

    if (exception instanceof ReadinessNotReadyException) {
      response
        .status(HttpStatus.SERVICE_UNAVAILABLE)
        .send(buildSuccessEnvelope(exception.readiness, requestId));
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse() as ValidationErrorBody | string;
      const { message, details } = this.parseHttpExceptionBody(body, status);
      this.logger.warn(`Request ${requestId} failed: ${status} ${message}`);
      response
        .status(status)
        .send(buildErrorEnvelope(errorCodeForStatus(status), message, requestId, details));
      return;
    }

    const error = exception instanceof Error ? exception : new Error(String(exception));
    this.logger.error(`Request ${requestId} failed with an unexpected error`, error.stack);
    response
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .send(
        buildErrorEnvelope(
          'INTERNAL_ERROR',
          'An unexpected error occurred. Please try again.',
          requestId,
        ),
      );
  }

  private parseHttpExceptionBody(
    body: ValidationErrorBody | string,
    status: number,
  ): { message: string; details?: Array<{ field: string; message: string }> } {
    if (typeof body === 'string') {
      return { message: body };
    }
    const raw = body.message;
    if (Array.isArray(raw)) {
      // class-validator produces messages such as "email must be an email".
      // The first token is the property name; the rest is the message.
      const details = raw.map((entry) => {
        const text = String(entry);
        const separator = text.indexOf(' ');
        if (separator === -1) {
          return { field: 'request', message: text };
        }
        return {
          field: text.slice(0, separator),
          message: text.slice(separator + 1),
        };
      });
      return { message: 'Validation failed', details };
    }
    if (typeof raw === 'string') {
      return { message: raw };
    }
    return { message: `Request failed with status ${status}` };
  }
}
