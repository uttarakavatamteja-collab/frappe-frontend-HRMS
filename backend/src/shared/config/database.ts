import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

// Global Prisma instance (prevents hot-reload issues in dev)
declare global {
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__prisma ??
  new PrismaClient({
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma;
}

// Log slow queries in dev
if (process.env.NODE_ENV === 'development') {
  prisma.$on('query', (e) => {
    if (e.duration > 200) {
      logger.warn(`Slow query (${e.duration}ms): ${e.query}`);
    }
  });
}

prisma.$on('error', (e) => {
  logger.error('Prisma error', e);
});

/**
 * Get a Prisma client scoped to a specific tenant.
 * Uses PostgreSQL session variable for RLS enforcement.
 */
export async function getTenantPrisma(tenantId: string): Promise<PrismaClient> {
  // Set the tenant context for Row-Level Security
  await prisma.$executeRawUnsafe(
    `SET LOCAL app.tenant_id = '${tenantId}'`
  );
  return prisma;
}

/**
 * Execute a function within a tenant-scoped transaction.
 * Automatically sets app.tenant_id for RLS.
 */
export async function withTenant<T>(
  tenantId: string,
  fn: (tx: PrismaClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${tenantId}'`);
    return fn(tx as unknown as PrismaClient);
  });
}
