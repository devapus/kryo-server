/**
 * Shared TypeScript types for Kyro.
 *
 * These types describe the wire contract between the API and its clients.
 * They must stay in sync with `packages/contracts` and with the API's
 * Swagger document; a drift check in the API test suite enforces this.
 */

/** Opaque branded identifier. Use `UserId`, `LoopId`, and similar aliases. */
export type Brand<T, B extends string> = T & { readonly __brand: B };

export type UserId = Brand<string, 'UserId'>;
export type LoopId = Brand<string, 'LoopId'>;
export type StrandId = Brand<string, 'StrandId'>;
export type PostId = Brand<string, 'PostId'>;
export type SpaceId = Brand<string, 'SpaceId'>;
export type ConversationId = Brand<string, 'ConversationId'>;
export type MessageId = Brand<string, 'MessageId'>;

/** Machine-readable error codes returned in the error envelope. */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

/**
 * Success envelope. Every successful API response uses this shape so clients
 * can rely on `data` and on cursor pagination metadata being present.
 */
export interface SuccessEnvelope<T> {
  data: T;
  meta: {
    requestId: string;
    page?: PageMeta;
  };
}

/** Cursor pagination metadata. `nextCursor` is null when there is no next page. */
export interface PageMeta {
  nextCursor: string | null;
  limit: number;
}

/** Failure envelope. `details` is present only for validation failures. */
export interface ErrorEnvelope {
  error: {
    code: ErrorCode;
    message: string;
    details?: Array<{ field: string; message: string }>;
    requestId: string;
  };
}

/** Opaque cursor used for cursor-based pagination (base64-encoded `createdAt:id`). */
export type Cursor = string;

/** Request body / query parameters for a cursor-paginated list. */
export interface PaginationParams {
  cursor?: Cursor;
  limit?: number;
}

/** Health of one backing dependency, as reported by the readiness endpoint. */
export interface DependencyHealth {
  status: 'up' | 'down';
  latencyMs?: number;
  error?: string;
}

/** Response body of `GET /health`. */
export interface HealthResponse {
  status: 'ok';
  service: 'kyro-api';
  version: string;
  uptimeSeconds: number;
}

/** Response body of `GET /health/ready`. */
export interface ReadinessResponse {
  status: 'ready' | 'not_ready';
  checks: {
    database: DependencyHealth;
    redis: DependencyHealth;
  };
}

/** Response body of `GET /api/v1`. */
export interface ApiInfoResponse {
  name: 'Kyro API';
  version: 'v1';
  status: 'ok';
  docs: '/docs';
}
