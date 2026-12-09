import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mediaUrl } from "@/lib/media";
import { providerFor, toPostgres } from "../prisma/effective-schema.mjs";

const schema = readFileSync("prisma/schema.prisma", "utf8").replace(/\r\n/g, "\n");

describe("providerFor", () => {
  it("uses Postgres for postgres:// and postgresql:// URLs", () => {
    expect(providerFor("postgresql://u:p@host:5432/db")).toBe("postgresql");
    expect(providerFor("postgres://u:p@host:6543/db?pgbouncer=true")).toBe("postgresql");
    expect(providerFor("  POSTGRESQL://u:p@host/db")).toBe("postgresql");
  });
  it("uses SQLite for file: URLs and when DATABASE_URL is missing", () => {
    expect(providerFor("file:./dev.db")).toBe("sqlite");
    expect(providerFor("")).toBe("sqlite");
  });
});

describe("toPostgres", () => {
  const pg = toPostgres(schema);

  it("switches only the datasource provider", () => {
    expect(pg).toMatch(/datasource db \{[^}]*provider = "postgresql"/);
    expect(pg).not.toContain('provider = "sqlite"');
    expect(pg).toContain('provider = "prisma-client-js"');
  });
  it("adds the query engine build Netlify Functions need", () => {
    expect(pg).toContain('binaryTargets = ["native", "rhel-openssl-3.0.x"]');
  });
  it("adds directUrl only when asked", () => {
    expect(pg).not.toContain("directUrl");
    expect(toPostgres(schema, { directUrl: true })).toContain('directUrl = env("DIRECT_URL")');
  });
  it("keeps every model", () => {
    const models = (s: string) => s.match(/^model \w+/gm);
    expect(models(pg)).toEqual(models(schema));
  });
  it("refuses a schema that isn't on SQLite", () => {
    expect(() => toPostgres(pg)).toThrow(/provider = "sqlite"/);
  });
});

describe("mediaUrl", () => {
  it("serves demo photos as static files and uploads through /media", () => {
    expect(mediaUrl("demo/vehicles/seed-1-1.svg")).toBe("/demo/vehicles/seed-1-1.svg");
    expect(mediaUrl("vehicles/abc123.jpg")).toBe("/media/vehicles/abc123.jpg");
  });
});
