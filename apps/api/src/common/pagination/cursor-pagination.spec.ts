import { describe, expect, it } from 'vitest';
import {
  decodeCursor,
  encodeCursor,
  parsePaginationQuery,
  DEFAULT_PAGE_SIZE,
} from './cursor-pagination';

describe('cursor pagination', () => {
  it('round-trips a (createdAt, id) pair through encode/decode', () => {
    const createdAt = new Date('2026-12-08T00:00:00.000Z');
    const cursor = encodeCursor(createdAt, '550e8400-e29b-41d4-a716-446655440000');
    const decoded = decodeCursor(cursor);
    expect(decoded.createdAt.toISOString()).toBe(createdAt.toISOString());
    expect(decoded.id).toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('rejects a malformed cursor', () => {
    expect(() => decodeCursor('not-a-cursor')).toThrow(/Invalid pagination cursor/);
    expect(() => decodeCursor('')).toThrow(/Invalid pagination cursor/);
  });

  it('defaults to page size 20 with no cursor', () => {
    const parsed = parsePaginationQuery({});
    expect(parsed.limit).toBe(DEFAULT_PAGE_SIZE);
    expect(parsed.cursor).toBeNull();
  });

  it('rejects a page size above the 100-row maximum instead of silently changing it', () => {
    expect(() => parsePaginationQuery({ limit: '500' })).toThrow();
  });

  it('rejects a limit below 1', () => {
    expect(() => parsePaginationQuery({ limit: '0' })).toThrow();
  });
});
