import "server-only";
import { adapter, TABLES } from "./adapter";
import { buildSeedState, DEFAULT_ORG, normalizeOrganization } from "./seed-data";
import type { LifecareState, Organization, TableName, TableRowMap } from "@/lib/domain/types";
import { getPlan, normalizePlan } from "@/lib/domain/plans";
import { authStore, type AuthUserRecord } from "@/lib/auth/store";
import { hashPassword, generateTemporaryPassword } from "@/lib/auth/password";
import type { AppRole } from "@/lib/auth/roles";

export const MEDIPRIME_ORG: Organization = normalizeOrganization({
  id: "org_mediprime_02",
  code: "MPH-ABUJA",
  name: "MediPrime Specialist Hospital",
  type: "HOSPITAL",
  status: "ACTIVE",
  city: "Abuja",
  plan: "PROFESSIONAL",
  subscriptionStatus: "ACTIVE",
  subscriptionEndsAt: new Date(Date.now() + 300 * 86_400_000).toISOString(),
  contactEmail: "admin@mediprime.health",
  phone: "+234 803 000 2000",
  address: "22 Aminu Kano Crescent, Wuse II",
  country: "Nigeria",
  maxStaff: 100,
  autoApproveStaff: true,
  createdAt: "2025-06-01T08:00:00.000Z",
});

export const STMARY_ORG: Organization = normalizeOrganization({
  id: "org_stmary_03",
  code: "SMH-PHC",
  name: "St. Mary General & Maternity Hospital",
  type: "HOSPITAL",
  status: "ACTIVE",
  city: "Port Harcourt",
  plan: "STARTER",
  subscriptionStatus: "TRIAL",
  subscriptionEndsAt: new Date(Date.now() + 12 * 86_400_000).toISOString(),
  contactEmail: "info@stmaryhealth.ng",
  phone: "+234 803 000 3000",
  address: "8 Old GRA Road",
  country: "Nigeria",
  maxStaff: 30,
  autoApproveStaff: false,
  createdAt: "2026-12-18T08:00:00.000Z",
});

const INSERT_ORDER: TableName[] = [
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
];

const FK_MAP: Partial<Record<TableName, Record<string, TableName>>> = {
  Visit: { patientId: "Patient" },
  Bed: { patientId: "Patient", visitId: "Visit" },
  Appointment: { patientId: "Patient" },
  ClinicalRecord: { patientId: "Patient", visitId: "Visit" },
  ClinicalOrder: { patientId: "Patient", visitId: "Visit" },
  Invoice: { patientId: "Patient", visitId: "Visit" },
  InvoiceLine: { invoiceId: "Invoice" },
  Claim: { invoiceId: "Invoice" },
  PurchaseOrder: { supplierId: "Supplier" },
};

/**
 * Provisions master + demo data for a hospital tenant with per-row generated IDs
 * and remapped foreign keys. Idempotent per table (skips tables already populated for orgId).
 */
export async function provisionTenantData(
  orgInput: Organization,
  options: { includeDemoData?: boolean; includeStaff?: boolean } = {},
): Promise<void> {
  const org = normalizeOrganization(orgInput);
  const includeDemo = options.includeDemoData ?? true;
  const includeStaff = options.includeStaff ?? includeDemo;
  const seed = buildSeedState(org, { includeDemoData: includeDemo });
  const current = await adapter.getState();

  const idMaps = new Map<TableName, Map<string, string>>();
  const allKnownIds = () => {
    const merged = new Map<string, string>();
    for (const m of idMaps.values()) {
      for (const [k, v] of m) merged.set(k, v);
    }
    return merged;
  };

  for (const table of INSERT_ORDER) {
    if (table === "StaffUser" && !includeStaff) continue;
    const orgRows = (current[table] as { id: string; orgId: string }[]).filter((r) => r.orgId === org.id);
    if (orgRows.length > 0) {
      // Already provisioned — still record ID identity so child FK remaps work.
      const map = new Map<string, string>();
      for (const r of orgRows) map.set(r.id, r.id);
      idMaps.set(table, map);
      continue;
    }

    const rows = seed[table] as unknown as ({ id: string } & Record<string, unknown>)[];
    const map = new Map<string, string>();
    idMaps.set(table, map);
    const fks = FK_MAP[table] ?? {};
    const globalMap = allKnownIds();

    for (let i = 0; i < rows.length; i += 8) {
      const chunk = rows.slice(i, i + 8);
      await Promise.all(
        chunk.map(async (row) => {
          const copy: Record<string, unknown> = { ...row };
          delete copy.id;
          delete copy.orgId;
          for (const [field, targetTable] of Object.entries(fks)) {
            const value = copy[field];
            if (typeof value === "string") {
              const mapped = idMaps.get(targetTable)?.get(value);
              if (mapped) copy[field] = mapped;
            }
          }
          if (table === "RealtimeEvent" && typeof copy.entityId === "string") {
            copy.entityId = globalMap.get(copy.entityId) ?? copy.entityId;
          }
          const created = await adapter.insert(
            table,
            { ...copy, orgId: org.id } as Omit<TableRowMap[typeof table], "id">,
          );
          map.set(row.id, created.id);
        }),
      );
    }
  }
}

/** Mirrors a hospital AuthUser into StaffUser so HIS directories/selects reflect real accounts. */
export async function mirrorStaffUser(user: AuthUserRecord): Promise<string | null> {
  if (!user.orgId || user.role === "SUPER_ADMIN") return null;
  const all = await adapter.all("StaffUser");
  const existing =
    all.find((s) => s.email.toLowerCase() === user.email.toLowerCase()) ??
    (user.staffUserId ? all.find((s) => s.id === user.staffUserId) : undefined);

  const values = {
    orgId: user.orgId,
    email: user.email.toLowerCase(),
    name: user.name,
    role: user.role,
    department: user.department,
    status: user.status,
    lastSeenAt: user.lastLoginAt,
  };

  let staffId: string;
  if (existing) {
    const changed =
      existing.name !== values.name ||
      existing.role !== values.role ||
      existing.department !== values.department ||
      existing.status !== values.status ||
      existing.lastSeenAt !== values.lastSeenAt ||
      existing.orgId !== values.orgId;
    if (changed) {
      await adapter.patch("StaffUser", existing.id, values);
    }
    staffId = existing.id;
  } else {
    const created = await adapter.insert("StaffUser", values);
    staffId = created.id;
  }

  if (user.staffUserId !== staffId) {
    await authStore.updateUser(user.id, { staffUserId: staffId });
  }
  return staffId;
}

export function makeOrgId(): string {
  return `org_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

export async function generateUniqueOrgCode(base: string): Promise<string> {
  const orgs = await adapter.all("Organization");
  const used = new Set(orgs.map((o) => o.code.toUpperCase()));
  if (!used.has(base.toUpperCase())) return base.toUpperCase();
  let n = 2;
  while (used.has(`${base.toUpperCase()}-${n}`) && n < 1000) n++;
  return `${base.toUpperCase()}-${n}`;
}

export async function recordPlatformEvent(input: {
  orgId: string;
  module?: string;
  action: string;
  summary: string;
  actor: string;
  entityType?: string;
  entityId?: string | null;
}) {
  await adapter.insert("RealtimeEvent", {
    orgId: input.orgId,
    domain: "system",
    module: input.module ?? "platform",
    action: input.action,
    entityType: input.entityType ?? "Organization",
    entityId: input.entityId ?? input.orgId,
    summary: input.summary,
    actor: input.actor,
    createdAt: new Date().toISOString(),
  });
}

type DemoSeedAccount = {
  email: string;
  phone: string;
  name: string;
  role: AppRole;
  orgCode: string;
  department: string;
  password: string;
};

function demoAccounts(): DemoSeedAccount[] {
  const generalPw = process.env.DEMO_ACCOUNT_PASSWORD || "Demo@2026";
  const adminPw = process.env.DEMO_ADMIN_PASSWORD || "Hospital@2026";
  return [
    { email: "admin@ksatria.health", phone: "+2348030001001", name: "Adaeze Eze", role: "HOSPITAL_ADMIN", orgCode: "KSH-LAGOS", department: "Administration", password: adminPw },
    { email: "doctor@ksatria.health", phone: "+2348030001002", name: "Dr. Amara Okafor", role: "DOCTOR", orgCode: "KSH-LAGOS", department: "General Medicine", password: generalPw },
    { email: "nurse@ksatria.health", phone: "+2348030001003", name: "Nurse Kemi Balogun", role: "NURSE", orgCode: "KSH-LAGOS", department: "ICU", password: generalPw },
    { email: "pharmacist@ksatria.health", phone: "+2348030001004", name: "Chidi Okoro", role: "PHARMACIST", orgCode: "KSH-LAGOS", department: "Pharmacy", password: generalPw },
    { email: "lab@ksatria.health", phone: "+2348030001005", name: "Ngozi Nwosu", role: "LAB_TECHNICIAN", orgCode: "KSH-LAGOS", department: "Laboratory", password: generalPw },
    { email: "radiology@ksatria.health", phone: "+2348030001006", name: "Dr. Ibrahim Musa", role: "RADIOLOGIST", orgCode: "KSH-LAGOS", department: "Radiology", password: generalPw },
    { email: "reception@ksatria.health", phone: "+2348030001007", name: "Bisi Adeyemi", role: "RECEPTIONIST", orgCode: "KSH-LAGOS", department: "Front Desk", password: generalPw },
    { email: "cashier@ksatria.health", phone: "+2348030001008", name: "Femi Lawal", role: "CASHIER", orgCode: "KSH-LAGOS", department: "Cashier", password: generalPw },
    { email: "accountant@ksatria.health", phone: "+2348030001009", name: "Oluwaseun Alabi", role: "ACCOUNTANT", orgCode: "KSH-LAGOS", department: "Finance", password: generalPw },
    { email: "admin@mediprime.health", phone: "+2348030002001", name: "Dr. Fatima Bello", role: "HOSPITAL_ADMIN", orgCode: "MPH-ABUJA", department: "Administration", password: adminPw },
    { email: "doctor@mediprime.health", phone: "+2348030002002", name: "Dr. Emeka Obi", role: "DOCTOR", orgCode: "MPH-ABUJA", department: "Cardiology", password: generalPw },
    { email: "nurse@mediprime.health", phone: "+2348030002003", name: "Nurse Grace Eze", role: "NURSE", orgCode: "MPH-ABUJA", department: "Maternity", password: generalPw },
  ];
}

async function runBootstrap(): Promise<void> {
  const isProd = process.env.NODE_ENV === "production";

  // 1. Ensure demo hospital tenants exist.
  const orgs = await adapter.all("Organization");
  const demoOrgs = [normalizeOrganization(DEFAULT_ORG), MEDIPRIME_ORG, STMARY_ORG];
  const resolvedOrgs: Organization[] = [];

  for (const demo of demoOrgs) {
    const existing =
      orgs.find((o) => o.id === demo.id) ??
      orgs.find((o) => o.code.toUpperCase() === demo.code.toUpperCase());
    if (existing) {
      resolvedOrgs.push(normalizeOrganization(existing));
      continue;
    }
    const values: Omit<Organization, "id"> = { ...demo };
    delete (values as Partial<Organization>).id;
    const created = await adapter.insert("Organization", values as Omit<Organization, "id">);
    resolvedOrgs.push(normalizeOrganization(created));
    await recordPlatformEvent({
      orgId: created.id,
      action: "TENANT_SEEDED",
      summary: `Hospital tenant ${created.name} (${created.code}) provisioned on ${getPlan(created.plan).name} plan`,
      actor: "lifecare-bootstrap",
      entityId: created.id,
    });
  }

  // 2. Ensure each demo hospital has reference/domain data.
  const currentState: LifecareState = await adapter.getState();
  for (const org of resolvedOrgs) {
    const deptCount = currentState.Department.filter((d) => d.orgId === org.id).length;
    if (deptCount === 0) {
      await provisionTenantData(org, { includeDemoData: true, includeStaff: true });
    }
  }

  // 3. Super Admin (software owner) account.
  const superEmail = (process.env.SUPER_ADMIN_EMAIL || "superadmin@lifecare.health").trim().toLowerCase();
  const existingSuper = await authStore.getUserByEmail(superEmail);
  if (!existingSuper) {
    let password = process.env.SUPER_ADMIN_PASSWORD || "";
    if (!password) {
      password = isProd ? generateTemporaryPassword() : "SuperAdmin@2026";
      if (isProd) {
        console.info(
          `\n[lifecare-bootstrap] Generated Super Admin password for ${superEmail}: ${password}\nSign in and change it immediately (or set SUPER_ADMIN_PASSWORD before first boot).\n`,
        );
      }
    }
    const now = new Date().toISOString();
    await authStore.createUser({
      email: superEmail,
      phone: process.env.SUPER_ADMIN_PHONE || "+2348000000001",
      name: process.env.SUPER_ADMIN_NAME || "Lifecare Platform Owner",
      passwordHash: await hashPassword(password),
      role: "SUPER_ADMIN",
      orgId: null,
      department: "Platform Operations",
      status: "ACTIVE",
      emailVerifiedAt: now,
      phoneVerifiedAt: now,
      lastLoginAt: null,
      staffUserId: null,
    });
  }

  // 4. Demo staff accounts (non-production by default).
  if (!isProd || process.env.DEMO_ACCOUNTS_ENABLED === "true") {
    for (const acct of demoAccounts()) {
      const org = resolvedOrgs.find((o) => o.code.toUpperCase() === acct.orgCode);
      if (!org) continue;
      const existing = await authStore.getUserByEmail(acct.email);
      if (!existing) {
        const phoneTaken = await authStore.getUserByPhone(acct.phone);
        const now = new Date().toISOString();
        const created = await authStore.createUser({
          email: acct.email,
          phone: phoneTaken ? "" : acct.phone,
          name: acct.name,
          passwordHash: await hashPassword(acct.password),
          role: acct.role,
          orgId: org.id,
          department: acct.department,
          status: "ACTIVE",
          emailVerifiedAt: now,
          phoneVerifiedAt: now,
          lastLoginAt: null,
          staffUserId: null,
        });
        await mirrorStaffUser(created);
      }
    }
  }

  // 5. Ensure pre-existing users have StaffUser mirror links.
  const allUsers = await authStore.listUsers();
  for (const user of allUsers) {
    if (user.role !== "SUPER_ADMIN" && !user.staffUserId) {
      await mirrorStaffUser(user);
    }
  }
}

declare global {
  var __lifecareBootstrapPromise: Promise<void> | undefined;
}

export function ensurePlatformBootstrap(): Promise<void> {
  if (!globalThis.__lifecareBootstrapPromise) {
    globalThis.__lifecareBootstrapPromise = runBootstrap().catch((err) => {
      globalThis.__lifecareBootstrapPromise = undefined;
      throw err;
    });
  }
  return globalThis.__lifecareBootstrapPromise;
}

export { normalizePlan, TABLES };
