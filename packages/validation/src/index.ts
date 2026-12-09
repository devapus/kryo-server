/**
 * Shared Zod validation schemas for Kyro.
 *
 * The same schemas run on API clients (for example the mobile app's
 * React Hook Form integration) and on the server (request validation), so
 * a value accepted by a client is accepted by the server and vice versa.
 * Validation parity is covered by tests in `apps/api`; the mobile
 * repository carries its own copy of this package and runs its own
 * parity tests (see ADR-008).
 *
 * Username and password rules below are the M0 proposals from the
 * implementation plan (decision D-05): 3–30 characters, lowercase letters,
 * digits, underscore and dot, starting with a letter, no consecutive dots.
 * They are provisional until the founder confirms them; changing them means
 * changing this file and its tests, not a scattered set of string checks.
 */
import { z } from 'zod';

/** Reserved usernames that can never be registered by a user. */
export const RESERVED_USERNAMES = [
  'admin',
  'administrator',
  'support',
  'help',
  'kyro',
  'system',
  'root',
  'official',
  'moderator',
  'security',
  'abuse',
  'postmaster',
  'webmaster',
  'null',
  'undefined',
] as const;

export const usernameSchema = z
  .string()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be at most 30 characters')
  .regex(
    /^[a-z][a-z0-9_.]*$/,
    'Username must start with a letter and contain only lowercase letters, digits, underscores and dots',
  )
  .refine((value) => !value.includes('..'), {
    message: 'Username must not contain consecutive dots',
  })
  .refine((value) => !value.endsWith('.') && !value.endsWith('_'), {
    message: 'Username must not end with a dot or underscore',
  })
  .refine((value) => !(RESERVED_USERNAMES as readonly string[]).includes(value), {
    message: 'This username is reserved',
  });

export const emailSchema = z
  .string()
  .email('Enter a valid email address')
  .max(254, 'Email address is too long')
  .transform((value) => value.trim().toLowerCase());

/**
 * Password rule for M1 registration. Eight characters minimum with at least
 * one letter and one digit; the server hashes with Argon2id (decision D-07)
 * and never stores or logs the plaintext.
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Password must contain at least one letter and one number');

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Display name is required')
  .max(50, 'Display name must be at most 50 characters');

export const bioSchema = z
  .string()
  .trim()
  .max(160, 'Bio must be at most 160 characters')
  .optional();

/** Cursor pagination query parameters shared by list endpoints. */
export const paginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Registration payload (M1). Defined now so client and server agree early. */
export const registerSchema = z.object({
  email: emailSchema,
  username: usernameSchema,
  displayName: displayNameSchema,
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
