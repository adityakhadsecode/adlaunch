import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const globalForPrisma = global as unknown as { prisma: PrismaClient | undefined };

let prisma: PrismaClient;

const getPrismaInstance = () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not defined");
  }

  // Disable ssl check if we are in local dev, or enable depending on environment
  const pool = new pg.Pool({
    connectionString,
    // Add SSL support for production databases like Neon/Supabase if needed
    ssl: connectionString.includes("localhost") || connectionString.includes("127.0.0.1")
      ? false
      : { rejectUnauthorized: false }
  });

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
};

if (process.env.NODE_ENV === "production") {
  prisma = getPrismaInstance();
} else {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = getPrismaInstance();
  }
  prisma = globalForPrisma.prisma;
}

export { prisma };
