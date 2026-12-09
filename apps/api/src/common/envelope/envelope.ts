/**
 * Response envelope helpers (spec §12.8, plan B4).
 *
 * Every API response uses one of two shapes so clients never have to guess:
 * - success: `{ data, meta: { requestId, page? } }`
 * - failure: `{ error: { code, message, details?, requestId } }`
 *
 * Controllers return plain data; the `EnvelopeInterceptor` wraps it. The
 * exception filter builds the failure shape. These helpers are the single
 * place that constructs either shape, which is what keeps the contract
 * consistent.
 */
import type { ErrorCode, PageMeta, SuccessEnvelope, ErrorEnvelope } from '@kyro/types';

export function buildSuccessEnvelope<T>(
  data: T,
  requestId: string,
  page?: PageMeta,
): SuccessEnvelope<T> {
  return {
    data,
    meta: page ? { requestId, page } : { requestId },
  };
}

export function buildErrorEnvelope(
  code: ErrorCode,
  message: string,
  requestId: string,
  details?: Array<{ field: string; message: string }>,
): ErrorEnvelope {
  return {
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      requestId,
    },
  };
}

/** Maps an HTTP status code to the public error code for that failure. */
export function errorCodeForStatus(status: number): ErrorCode {
  switch (status) {
    case 400:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 429:
      return 'RATE_LIMITED';
    default:
      return 'INTERNAL_ERROR';
  }
}
