/**
 * Create (or reset) an admin staff account, without loading demo data.
 * Use this to set up the owner's login on a fresh production database:
 *
 *   npm run create-admin -- --email owner@dealership.co.uk --name "Jane Smith" --password "a-long-password"
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  const name = arg("name")?.trim();
  const password = arg("password");
  if (!email || !name || !password) {
    console.error('Usage: npm run create-admin -- --email you@example.com --name "Your Name" --password "min 8 chars"');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }
  const db = new PrismaClient();
  const passwordHash = await bcrypt.hash(password, 12);
  const staff = await db.staff.upsert({
    where: { email },
    update: { name, passwordHash, role: "ADMIN", active: true, sessionVersion: { increment: 1 } },
    create: { email, name, passwordHash, role: "ADMIN" },
  });
  console.log(`Admin account ready: ${staff.email}. Sign in at /admin/login`);
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
