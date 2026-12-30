import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? new PrismaClient({
  adapter: new PrismaPg({
    connectionString: databaseUrl ?? "postgresql://localhost:5432/resume_analyzer",
  }),
});

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
