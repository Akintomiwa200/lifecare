import "dotenv/config";
import { buildSeedState } from "../lib/data/seed-data";
import { ensurePlatformBootstrap, provisionTenantData } from "../lib/data/provisioning";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to seed PostgreSQL. Copy .env.example to .env first.");
  }

  const { PrismaAdapter } = await import("../lib/data/adapter");
  const adapter = new PrismaAdapter();
  const seed = buildSeedState();

  const existingOrgs = await adapter.all("Organization");
  if (existingOrgs.length === 0) {
    const { id: _id, ...orgValues } = seed.Organization[0];
    void _id;
    await adapter.insert("Organization", orgValues);
  }

  await provisionTenantData(seed.Organization[0], { includeDemoData: true, includeStaff: true });
  await ensurePlatformBootstrap();

  console.log("PostgreSQL tenant data and auth accounts ensured (Super Admin + demo hospital users).");
  await dbClose();
}

async function dbClose() {
  const { db } = await import("../prisma/db");
  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
