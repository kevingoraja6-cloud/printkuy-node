import path from 'path';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function buildDatabaseUrl() {
  const raw = (process.env.DATABASE_URL ?? '').trim().replace(/^["']|["']$/g, '');
  if (!raw) return raw;

  const url = new URL(raw);
  const caPath = path.join(process.cwd(), 'prisma', 'isrgrootx1.pem');
  url.searchParams.delete('ssl');
  url.searchParams.delete('sslmode');
  url.searchParams.set('sslaccept', 'strict');
  url.searchParams.set('sslcert', caPath);
  url.searchParams.set('connect_timeout', '5');
  url.searchParams.set('pool_timeout', '5');
  return url.toString();
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: buildDatabaseUrl(),
      },
    },
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
