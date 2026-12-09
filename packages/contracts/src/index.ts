/**
 * API contract catalogue for Kyro.
 *
 * This is the single source of truth for which endpoints exist in the
 * current milestone. An endpoint is listed here only when it is implemented
 * with real business logic; the catalogue must never contain placeholders.
 * The API test suite fails if the live Swagger document and this catalogue
 * drift apart (see `apps/api/test/contracts.spec.ts`).
 *
 * M0 implements health and API-info endpoints only. Auth, users, posts,
 * Loops, Spaces, messaging, discovery, notifications and moderation
 * endpoints are added with their milestones, per the specification's
 * endpoint catalogue (Part 15).
 */
import type { ErrorCode } from '@kyro/types';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface EndpointContract {
  method: HttpMethod;
  path: string;
  description: string;
  /** True when the endpoint requires an authenticated session (M1 onwards). */
  authenticated: boolean;
  /** Error codes this endpoint may return, beyond INTERNAL_ERROR. */
  errorCodes: ErrorCode[];
}

export const API_VERSION = 'v1' as const;
export const API_BASE_PATH = '/api/v1' as const;

/** Endpoints implemented in the current milestone. */
export const ENDPOINTS: EndpointContract[] = [
  {
    method: 'GET',
    path: '/health',
    description: 'Liveness probe. Returns 200 whenever the process is running.',
    authenticated: false,
    errorCodes: [],
  },
  {
    method: 'GET',
    path: '/health/ready',
    description:
      'Readiness probe. Checks PostgreSQL (SELECT 1) and Redis (PING); returns 503 when any dependency is down.',
    authenticated: false,
    errorCodes: [],
  },
  {
    method: 'GET',
    path: '/api/v1',
    description: 'API information: name, version and documentation location.',
    authenticated: false,
    errorCodes: [],
  },
];

/**
 * Planned endpoints from the specification (Part 15), listed here for
 * reference only. They are intentionally NOT part of `ENDPOINTS` until the
 * milestone that implements them lands.
 */
export const PLANNED_ENDPOINTS: Array<{
  milestone: 'M1' | 'M2' | 'M3';
  method: HttpMethod;
  path: string;
}> = [
  { milestone: 'M1', method: 'POST', path: '/api/v1/auth/register' },
  { milestone: 'M1', method: 'POST', path: '/api/v1/auth/login' },
  { milestone: 'M1', method: 'POST', path: '/api/v1/auth/logout' },
  { milestone: 'M1', method: 'POST', path: '/api/v1/auth/refresh' },
  { milestone: 'M1', method: 'GET', path: '/api/v1/auth/me' },
  { milestone: 'M1', method: 'GET', path: '/api/v1/users/:username' },
  { milestone: 'M1', method: 'PATCH', path: '/api/v1/users/me' },
  { milestone: 'M1', method: 'POST', path: '/api/v1/posts' },
  { milestone: 'M1', method: 'GET', path: '/api/v1/feed/home' },
  { milestone: 'M1', method: 'GET', path: '/api/v1/feed/following' },
  { milestone: 'M2', method: 'POST', path: '/api/v1/loops' },
  { milestone: 'M2', method: 'GET', path: '/api/v1/loops/:id' },
  { milestone: 'M2', method: 'POST', path: '/api/v1/loops/:loopId/strands' },
  { milestone: 'M2', method: 'GET', path: '/api/v1/loops/:loopId/weave' },
  { milestone: 'M3', method: 'POST', path: '/api/v1/spaces' },
  { milestone: 'M3', method: 'POST', path: '/api/v1/conversations' },
  { milestone: 'M3', method: 'GET', path: '/api/v1/discover' },
  { milestone: 'M3', method: 'GET', path: '/api/v1/search' },
  { milestone: 'M1', method: 'GET', path: '/api/v1/notifications' },
  { milestone: 'M1', method: 'POST', path: '/api/v1/reports' },
];
