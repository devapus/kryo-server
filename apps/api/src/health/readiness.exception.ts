/**
 * Thrown by the health service when a readiness check fails.
 *
 * Carried through to the exception filter, which returns the readiness
 * payload as a success-shaped body with HTTP 503 — "unhealthy" is a
 * state, not an application error, and must be distinguishable from one.
 */
import { HttpException, HttpStatus } from '@nestjs/common';
import type { ReadinessResponse } from '@kyro/types';

export class ReadinessNotReadyException extends HttpException {
  readonly readiness: ReadinessResponse;

  constructor(readiness: ReadinessResponse) {
    super('Service not ready', HttpStatus.SERVICE_UNAVAILABLE);
    this.readiness = readiness;
  }
}
