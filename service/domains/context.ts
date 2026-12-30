import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";
import type { LifecareState, Organization, TableName } from "@/lib/domain/types";
import type { AppRole } from "@/lib/auth/roles";

export type DomainContext = {
  orgId: string;
  actor: string;
  role: AppRole;
};

export async function requireTenantOrg(ctx: DomainContext): Promise<Organization> {
  if (!ctx.orgId) throw new Error("No hospital tenant context selected.");
  const orgs = await adapter.all("Organization");
  const raw = orgs.find((o) => o.id === ctx.orgId);
  if (!raw) throw new Error("Hospital tenant not found.");
  const org = normalizeOrganization(raw);
  if (org.status !== "ACTIVE" || org.subscriptionStatus === "SUSPENDED") {
    throw new Error("This hospital subscription is suspended or inactive. Contact Lifecare support.");
  }
  return org;
}

export function nextSequence<T extends { orgId: string }>(
  rows: T[],
  key: keyof T,
  orgId: string,
  prefix: string,
  start: number,
): string {
  let max = start - 1;
  const re = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\d+)$`);
  for (const row of rows) {
    if (row.orgId !== orgId) continue;
    const val = row[key];
    if (typeof val !== "string") continue;
    const match = re.exec(val);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `${prefix}${max + 1}`;
}

export async function assertOrgEntity<K extends TableName>(
  table: K,
  id: string,
  orgId: string,
): Promise<LifecareState[K][number]> {
  const rows = await adapter.all(table);
  const found = rows.find((r) => r.id === id && (r as { orgId?: string }).orgId === orgId);
  if (!found) throw new Error(`${table} not found in this hospital.`);
  return found;
}
