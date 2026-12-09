/**
 * Cursor pagination helpers (spec §12.8, plan §4.11).
 *
 * Lists are paginated by an opaque cursor that encodes the last seen row's
 * `(createdAt, id)` pair. This is stable under concurrent inserts, unlike
 * offset pagination, and it bounds every list query: default page size 20,
 * maximum 100. Clients must treat the cursor as opaque and pass it back
 * verbatim.
 */
import { z } from 'zod';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

const paginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export interface ParsedPagination {
  limit: number;
  /** Decoded cursor, or null for the first page. */
  cursor: { createdAt: Date; id: string } | null;
}

/**
 * Parses and validates `cursor`/`limit` query parameters. An invalid cursor
 * is a client error, not a silent reset to the first page.
 */
export function parsePaginationQuery(query: unknown): ParsedPagination {
  const parsed = paginationQuerySchema.parse(query);
  return {
    limit: parsed.limit,
    cursor: parsed.cursor ? decodeCursor(parsed.cursor) : null,
  };
}

/** Encodes a row's sort key into an opaque, URL-safe cursor. */
export function encodeCursor(createdAt: Date, id: string): string {
  const payload = `${createdAt.toISOString()}|${id}`;
  return Buffer.from(payload, 'utf8').toString('base64url');
}

/** Decodes a cursor produced by `encodeCursor`. Throws on malformed input. */
export function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  let decoded: string;
  try {
    decoded = Buffer.from(cursor, 'base64url').toString('utf8');
  } catch {
    throw new Error('Invalid pagination cursor');
  }
  const separator = decoded.indexOf('|');
  if (separator === -1) {
    throw new Error('Invalid pagination cursor');
  }
  const createdAt = new Date(decoded.slice(0, separator));
  const id = decoded.slice(separator + 1);
  if (Number.isNaN(createdAt.getTime()) || id.length === 0) {
    throw new Error('Invalid pagination cursor');
  }
  return { createdAt, id };
}
