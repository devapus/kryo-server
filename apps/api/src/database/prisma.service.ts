/**
 * Prisma service — the single access point to PostgreSQL.
 *
 * Prisma 7 reads the connection string from `prisma.config.ts`, which in
 * turn reads `DATABASE_URL` from the environment. The client itself needs
 * a driver adapter to connect (Prisma 7 cannot connect from the
 * connection string alone), so this service constructs one from the same
 * `DATABASE_URL` and passes it to the client. The client is generated
 * into `src/generated/prisma` (see `prisma/schema.prisma`) and that
 * directory is git-ignored; run `pnpm prisma:generate` after checkout.
 *
 * Lifecycle: connect on module init, disconnect on shutdown. All
 * multi-record writes in domain services must use `prisma.$transaction`.
 */
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    // Prisma 7 requires a driver adapter: the client cannot connect from
    // the connection string alone. The adapter reads DATABASE_URL, which
    // ConfigModule validates at startup (see .env.example).
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is required (see .env.example)');
    }
    super({ adapter: new PrismaPg({ connectionString }) });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected to PostgreSQL');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
