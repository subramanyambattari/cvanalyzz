import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

config({ path: ".env.local" });
config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Use Neon’s direct connection for schema changes; the app uses the pooled URL at runtime.
    url: env("DATABASE_URL_UNPOOLED"),
  },
});
