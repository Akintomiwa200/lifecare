import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/prisma/db";
import { buildSeedState, DEFAULT_ORG, normalizeOrganization } from "./seed-data";
import type { AnyRow, LifecareState, TableName } from "../domain/types";

export const TABLES: readonly TableName[] = [
  "Organization",
  "Department",
  "StaffUser",
  "Patient",
  "Visit",
  "Bed",
  "Appointment",
  "CrmLead",
  "ClinicalRecord",
  "ClinicalOrder",
  "InventoryItem",
  "Tariff",
  "Invoice",
  "InvoiceLine",
  "Claim",
  "Supplier",
  "PurchaseOrder",
  "Integration",
  "ConfigSetting",
  "RealtimeEvent",
] as const;

const DATE_FIELDS = new Set([
  "createdAt",
  "updatedAt",
  "dateOfBirth",
  "arrivedAt",
  "dischargedAt",
  "scheduledAt",
  "recordedAt",
  "expiryDate",
  "issuedAt",
  "submittedAt",
  "orderedAt",
  "lastSeenAt",
  "lastSyncAt",
  "subscriptionEndsAt",
]);

function normalizeRow<T extends AnyRow>(row: unknown): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row as Record<string, unknown>)) {
    out[key] = value instanceof Date ? value.toISOString() : value;
  }
  return out as T;
}

function decodeValues(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || key === "id") continue;
    if (DATE_FIELDS.has(key) && typeof value === "string") {
      const date = new Date(value);
      out[key] = Number.isNaN(date.getTime()) ? null : date;
    } else {
      out[key] = value;
    }
  }
  return out;
}

export interface DataAdapter {
  readonly mode: "postgres" | "demo";
  all<K extends TableName>(table: K): Promise<LifecareState[K]>;
  insert<K extends TableName>(
    table: K,
    row: Omit<LifecareState[K][number], "id">,
  ): Promise<LifecareState[K][number]>;
  patch<K extends TableName>(
    table: K,
    id: string,
    values: Partial<LifecareState[K][number]>,
  ): Promise<LifecareState[K][number] | null>;
  getState(): Promise<LifecareState>;
}

type ModelAccessor = {
  all: () => Promise<unknown[]>;
  create: (values: Record<string, unknown>) => Promise<unknown>;
  where: (filter: Record<string, unknown>) => {
    updateFirst: (values: Record<string, unknown>) => Promise<unknown>;
  };
};

export class PrismaAdapter implements DataAdapter {
  readonly mode = "postgres" as const;

  private model(table: TableName): ModelAccessor {
    // Dynamic dispatch over the Prisma 8 generated contract models.
    return (db.orm.public as unknown as Record<string, ModelAccessor>)[table];
  }

  async all<K extends TableName>(table: K): Promise<LifecareState[K]> {
    const rows = await this.model(table).all();
    return rows.map((r) => normalizeRow(r)) as LifecareState[K];
  }

  async insert<K extends TableName>(
    table: K,
    row: Omit<LifecareState[K][number], "id">,
  ): Promise<LifecareState[K][number]> {
    const created = await this.model(table).create(decodeValues(row as Record<string, unknown>));
    return normalizeRow(created) as LifecareState[K][number];
  }

  async patch<K extends TableName>(
    table: K,
    id: string,
    values: Partial<LifecareState[K][number]>,
  ): Promise<LifecareState[K][number] | null> {
    const updated = await this.model(table)
      .where({ id })
      .updateFirst(decodeValues(values as Record<string, unknown>));
    return updated ? (normalizeRow(updated) as LifecareState[K][number]) : null;
  }

  async getState(): Promise<LifecareState> {
    const entries = await Promise.all(
      TABLES.map(async (table) => [table, await this.all(table)] as const),
    );
    return Object.fromEntries(entries) as LifecareState;
  }
}

const DEMO_FILE = path.join(process.cwd(), ".lifecare", "demo-state.json");

class MemoryAdapter implements DataAdapter {
  readonly mode = "demo" as const;
  private state: LifecareState;
  private writeQueue: Promise<void> = Promise.resolve();
  private readonly ready: Promise<void>;

  constructor() {
    this.state = buildSeedState();
    this.ready = this.load();
  }

  private async load() {
    try {
      const raw = await readFile(DEMO_FILE, "utf8");
      const parsed = JSON.parse(raw) as LifecareState;
      if (parsed.Organization?.length) {
        this.state = {
          ...this.state,
          ...parsed,
          Organization: parsed.Organization.map((o) => normalizeOrganization(o)),
        };
      }
    } catch {
      // First run: use the built-in seed.
    }
  }

  private persist() {
    this.writeQueue = this.writeQueue.then(async () => {
      try {
        await mkdir(path.dirname(DEMO_FILE), { recursive: true });
        await writeFile(DEMO_FILE, JSON.stringify(this.state, null, 2), "utf8");
      } catch {
        // Demo persistence is best-effort.
      }
    });
  }

  async all<K extends TableName>(table: K): Promise<LifecareState[K]> {
    await this.ready;
    return this.state[table].slice() as LifecareState[K];
  }

  async insert<K extends TableName>(
    table: K,
    row: Omit<LifecareState[K][number], "id">,
  ): Promise<LifecareState[K][number]> {
    await this.ready;
    const id = `${table.slice(0, 3).toLowerCase()}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const created = { ...row, id } as LifecareState[K][number];
    this.state[table] = [created, ...this.state[table]] as LifecareState[K];
    this.persist();
    return created;
  }

  async patch<K extends TableName>(
    table: K,
    id: string,
    values: Partial<LifecareState[K][number]>,
  ): Promise<LifecareState[K][number] | null> {
    await this.ready;
    let updated: LifecareState[K][number] | null = null;
    this.state[table] = this.state[table].map((row) => {
      if (row.id !== id) return row;
      updated = { ...row, ...values, id: row.id } as LifecareState[K][number];
      return updated;
    }) as LifecareState[K];
    if (updated) this.persist();
    return updated;
  }

  async getState(): Promise<LifecareState> {
    await this.ready;
    return this.state;
  }
}

const globalForAdapter = globalThis as typeof globalThis & {
  __lifecareAdapter?: DataAdapter;
};

export const adapter: DataAdapter = (globalForAdapter.__lifecareAdapter ??=
  process.env.DATABASE_URL ? new PrismaAdapter() : new MemoryAdapter());

export async function getOrganization() {
  const orgs = await adapter.all("Organization");
  return orgs[0] ?? DEFAULT_ORG;
}
