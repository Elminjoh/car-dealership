// One schema file, two databases. The provider is picked from DATABASE_URL:
//
//   file:...           → SQLite      (local development, `npm run share`, Docker preview)
//   postgres(ql)://... → PostgreSQL  (Netlify and other serverless hosts)
//
// prisma/schema.prisma is written for SQLite and stays the only file you edit.
// When DATABASE_URL points at Postgres, a copy with the provider switched is
// written to prisma/.generated/schema.prisma and Prisma uses that instead
// (prisma.config.ts and scripts/prisma-generate-if-needed.mjs both call this).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const SOURCE_SCHEMA = "prisma/schema.prisma";
export const POSTGRES_SCHEMA = "prisma/.generated/schema.prisma";

/** "postgresql" for postgres:// or postgresql:// URLs, otherwise "sqlite". */
export function providerFor(url = process.env.DATABASE_URL ?? "") {
  return /^postgres(ql)?:\/\//i.test(url.trim()) ? "postgresql" : "sqlite";
}

/** Rewrite the SQLite schema for Postgres. */
export function toPostgres(schema, { directUrl = false } = {}) {
  const switched = schema.replace(/(datasource\s+db\s*\{[^}]*?provider\s*=\s*)"sqlite"/, '$1"postgresql"');
  if (switched === schema) throw new Error(`Expected provider = "sqlite" in the datasource block of ${SOURCE_SCHEMA}`);

  let out = switched.replace(
    /(provider\s*=\s*"prisma-client-js")/,
    // Netlify Functions run on Amazon Linux (AWS Lambda), which needs its own query engine build.
    '$1\n  binaryTargets = ["native", "rhel-openssl-3.0.x"]',
  );
  if (directUrl) {
    // Optional: a direct (non-pooled) connection for `prisma db push`, e.g. Supabase's port 5432 URL.
    out = out.replace(/(url\s*=\s*env\("DATABASE_URL"\))/, '$1\n  directUrl = env("DIRECT_URL")');
  }
  return `// GENERATED from ${SOURCE_SCHEMA} by prisma/effective-schema.mjs. Do not edit; edit ${SOURCE_SCHEMA} instead.\n${out}`;
}

/**
 * The schema Prisma should use for the current DATABASE_URL, as { path, content, provider }.
 * Writes the Postgres copy when it's needed and out of date.
 */
export function effectiveSchema(root = process.cwd()) {
  const source = readFileSync(path.join(root, SOURCE_SCHEMA), "utf8").replace(/\r\n/g, "\n");
  if (providerFor() === "sqlite") return { path: SOURCE_SCHEMA, content: source, provider: "sqlite" };

  const content = toPostgres(source, { directUrl: Boolean(process.env.DIRECT_URL?.trim()) });
  const file = path.join(root, POSTGRES_SCHEMA);
  if (!existsSync(file) || readFileSync(file, "utf8") !== content) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return { path: POSTGRES_SCHEMA, content, provider: "postgresql" };
}
