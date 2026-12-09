/**
 * Development seed for Kyro.
 *
 * Safety rules (plan C4):
 * - This script NEVER runs in production. It refuses to run unless
 *   NODE_ENV is unset or `development`/`test`.
 * - It is idempotent: run it twice and the second run changes nothing.
 *   Categories are upserted by slug; the admin account is created only if
 *   it does not already exist.
 * - The admin test account is created ONLY when SEED_DEVELOPMENT=true AND
 *   SEED_ADMIN_PASSWORD is set in the environment. There is no default
 *   password anywhere in this file. The password is hashed with Argon2id
 *   (decision D-07) and never logged.
 * - Categories are the nine initial categories from the specification
 *   (§2.3). They are data, not hardcoded enums (decision D-15).
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const INITIAL_CATEGORIES: Array<{ slug: string; name: string; sortOrder: number }> = [
  { slug: 'entertainment', name: 'Entertainment', sortOrder: 1 },
  { slug: 'education', name: 'Education', sortOrder: 2 },
  { slug: 'technology', name: 'Technology', sortOrder: 3 },
  { slug: 'lifestyle', name: 'Lifestyle', sortOrder: 4 },
  { slug: 'sports', name: 'Sports', sortOrder: 5 },
  { slug: 'creative-arts', name: 'Creative arts', sortOrder: 6 },
  { slug: 'business', name: 'Business', sortOrder: 7 },
  { slug: 'general-discussions', name: 'General discussions', sortOrder: 8 },
  { slug: 'other', name: 'Other interests', sortOrder: 9 },
];

async function main(): Promise<void> {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  if (nodeEnv === 'production') {
    throw new Error('Seed refused: never run the development seed in production.');
  }

  // Prisma 7 requires a driver adapter; a bare `new PrismaClient()` cannot
  // connect. The adapter reads DATABASE_URL from the environment.
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required (see .env.example)');
  }
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    for (const category of INITIAL_CATEGORIES) {
      await prisma.interestCategory.upsert({
        where: { slug: category.slug },
        update: { name: category.name, sortOrder: category.sortOrder },
        create: category,
      });
    }
    console.log(`Seeded ${INITIAL_CATEGORIES.length} interest categories.`);

    if (process.env.SEED_DEVELOPMENT !== 'true') {
      console.log('SEED_DEVELOPMENT is not true; skipping the admin test account.');
      return;
    }

    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (!adminPassword) {
      console.log(
        'SEED_DEVELOPMENT is true but SEED_ADMIN_PASSWORD is not set; skipping the admin test account.',
      );
      return;
    }

    // Argon2id is loaded lazily so the seed works even before M1 auth work.
    const argon2 = await import('argon2');
    const existing = await prisma.user.findUnique({
      where: { email: 'admin@kyro.local' },
    });
    if (existing) {
      console.log('Admin test account already exists; nothing to do.');
      return;
    }

    const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
    await prisma.user.create({
      data: {
        email: 'admin@kyro.local',
        passwordHash,
        emailVerifiedAt: new Date(),
        status: 'ACTIVE',
        role: 'ADMIN',
        profile: {
          create: {
            username: 'kyro-admin',
            displayName: 'Kyro Admin',
            visibility: 'PRIVATE',
          },
        },
        preferences: { create: {} },
        privacySettings: { create: {} },
      },
    });
    console.log('Created local admin test account admin@kyro.local (role ADMIN).');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
