import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Database module. Global because every domain module needs the Prisma
 * client, and there is exactly one database. It exports nothing
 * domain-specific, so it can never create a circular dependency.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
