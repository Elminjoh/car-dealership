import "dotenv/config";
import { defineConfig } from "prisma/config";
import { effectiveSchema } from "./prisma/effective-schema.mjs";

export default defineConfig({
  // prisma/schema.prisma (SQLite), or a Postgres copy of it when DATABASE_URL is postgres://
  schema: effectiveSchema().path,
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  engine: "classic",
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
