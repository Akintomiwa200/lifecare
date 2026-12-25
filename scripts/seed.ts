import "dotenv/config";
import { PrismaAdapter, TABLES } from "../lib/data/adapter";
import { buildSeedState } from "../lib/data/seed-data";
import type { LifecareState, TableName } from "../lib/domain/types";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to seed PostgreSQL. Copy .env.example to .env first.");
  }

  const adapter = new PrismaAdapter();
  const seed = buildSeedState();
  let insertedTables = 0;

  for (const table of TABLES) {
    const existing = await adapter.all(table);
    if (existing.length > 0) continue;
    const rows = seed[table] as unknown as Record<string, unknown>[];
    for (const row of rows) {
      const values = { ...row };
      delete values.id;
      await adapter.insert(table, values as Omit<LifecareState[TableName][number], "id">);
    }
    insertedTables += 1;
    console.log(`Seeded ${table}: ${rows.length} rows`);
  }

  console.log(
    insertedTables === 0
      ? "Database already contains data — no rows inserted."
      : `Seed complete: ${insertedTables} tables populated.`,
  );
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
