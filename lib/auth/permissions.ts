import { DOMAINS, MODULES, getModule, type DomainDefinition, type DomainId, type ModuleDefinition } from "@/lib/domain/domains";
import type { ActionType, TableName } from "@/lib/domain/types";
import type { AppRole } from "./roles";

export const PERMISSIONS = [
  "platform:manage",
  "tenant:manage",
  "users:manage",
  "roles:view",
  "audit:view",
  "patients:write",
  "visits:write",
  "visits:status",
  "beds:write",
  "appointments:write",
  "emr:write",
  "orders:create",
  "orders:result",
  "inventory:write",
  "billing:write",
  "claims:write",
  "procurement:write",
  "settings:manage",
  "integrations:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<Permission, string> = {
  "platform:manage": "Platform & Tenant Administration (SaaS Owner)",
  "tenant:manage": "Hospital Settings & Subscription",
  "users:manage": "Staff Accounts, Roles & Approvals",
  "roles:view": "View Role & Permission Matrix",
  "audit:view": "Audit Trail & Security Logs",
  "patients:write": "Register & Update Patients",
  "visits:write": "Register Patient Visits",
  "visits:status": "Update Visit Status & Disposition",
  "beds:write": "Assign & Release Beds",
  "appointments:write": "Book & Confirm Appointments",
  "emr:write": "Write EMR Clinical Notes",
  "orders:create": "Create Clinical / Lab / Imaging Orders",
  "orders:result": "Result & Dispense Clinical Orders",
  "inventory:write": "Adjust Inventory & Stock Levels",
  "billing:write": "Issue Invoices & Record Payments",
  "claims:write": "Submit Insurance Claims",
  "procurement:write": "Raise Purchase Orders",
  "settings:manage": "Manage Configuration Settings",
  "integrations:manage": "Synchronise Integrations (LIS/RIS/ERP)",
};

export const ROLE_PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  HOSPITAL_ADMIN: [
    "tenant:manage",
    "users:manage",
    "roles:view",
    "audit:view",
    "patients:write",
    "visits:write",
    "visits:status",
    "beds:write",
    "appointments:write",
    "emr:write",
    "orders:create",
    "orders:result",
    "inventory:write",
    "billing:write",
    "claims:write",
    "procurement:write",
    "settings:manage",
    "integrations:manage",
  ],
  DOCTOR: [
    "patients:write",
    "visits:write",
    "visits:status",
    "beds:write",
    "appointments:write",
    "emr:write",
    "orders:create",
  ],
  NURSE: [
    "patients:write",
    "visits:write",
    "visits:status",
    "beds:write",
    "appointments:write",
    "emr:write",
  ],
  PHARMACIST: ["orders:result", "inventory:write", "procurement:write"],
  LAB_TECHNICIAN: ["orders:result", "integrations:manage"],
  RADIOLOGIST: ["orders:result", "orders:create", "integrations:manage"],
  RECEPTIONIST: ["patients:write", "visits:write", "appointments:write", "beds:write"],
  CASHIER: ["billing:write"],
  ACCOUNTANT: ["billing:write", "claims:write", "procurement:write", "integrations:manage"],
};

export function hasPermission(role: AppRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function permissionsForRole(role: AppRole): Permission[] {
  return [...(ROLE_PERMISSIONS[role] ?? [])];
}

export function hasAnyPermission(role: AppRole, permissions: readonly Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

const ALL_SLUGS = MODULES.map((m) => m.slug);

/**
 * Dashboard child-page permission keys.
 * Platform child pages are additionally keyed by their own Permission below.
 */
export const ROLE_MODULES: Record<AppRole, readonly string[] | "*"> = {
  SUPER_ADMIN: "*",
  HOSPITAL_ADMIN: "*",
  DOCTOR: [
    "patient-profile",
    "online-registration",
    "registration",
    "electronic-medical-record",
    "outpatient",
    "inpatient",
    "emergency",
    "critical-care",
    "bed-management",
    "operating-theatre",
    "delivery-room",
    "diagnostic-support",
    "pharmacy",
    "catalogue",
    "analytics",
  ],
  NURSE: [
    "patient-profile",
    "bed-management",
    "critical-care",
    "emergency",
    "electronic-medical-record",
    "outpatient",
    "operating-theatre",
    "delivery-room",
    "inpatient",
  ],
  PHARMACIST: ["pharmacy", "warehouse-inventory", "catalogue", "patient-profile", "purchasing"],
  LAB_TECHNICIAN: ["diagnostic-support", "lis-integration", "patient-profile"],
  RADIOLOGIST: ["ris-integration", "diagnostic-support", "electronic-medical-record", "patient-profile"],
  RECEPTIONIST: [
    "registration",
    "online-registration",
    "patient-profile",
    "bed-management",
    "healthcare-crm",
    "outpatient",
  ],
  CASHIER: ["cashier-patient-billing", "tariff-management", "dashboard"],
  ACCOUNTANT: [
    "cashier-patient-billing",
    "claim",
    "tariff-management",
    "purchasing",
    "financial-integration",
    "analytics",
    "dashboard",
  ],
};

export function canAccessModule(role: AppRole, moduleSlug: string): boolean {
  const allowed = ROLE_MODULES[role] ?? [];
  if (allowed === "*") return true;
  if (!getModule(moduleSlug)) return false;
  return allowed.includes(moduleSlug);
}

export function moduleSlugsForRole(role: AppRole): string[] {
  const allowed = ROLE_MODULES[role] ?? [];
  return allowed === "*" ? [...ALL_SLUGS] : allowed.filter((slug) => Boolean(getModule(slug)));
}

export function accessibleModules(role: AppRole): ModuleDefinition[] {
  return MODULES.filter((m) => canAccessModule(role, m.slug));
}

export function accessibleDomains(role: AppRole): DomainDefinition[] {
  const slugs = new Set(moduleSlugsForRole(role));
  const domains: DomainDefinition[] = [];
  const ids: DomainId[] = ["patient", "clinical", "it-core", "commercial"];
  for (const id of ids) {
    const sample = MODULES.find((m) => m.domain === id);
    if (!sample) continue;
    const modules = MODULES.filter((m) => m.domain === id && slugs.has(m.slug));
    if (modules.length === 0) continue;
    // Build DomainDefinition with filtered modules using same metadata from DOMAINS-like shape
    const domainMeta = getDomainMeta(id);
    domains.push({ ...domainMeta, modules });
  }
  return domains;
}

function getDomainMeta(id: DomainId): Omit<DomainDefinition, "modules"> {
  const d = DOMAINS.find((x) => x.id === id)!;
  return { id: d.id, name: d.name, shortName: d.shortName, description: d.description, color: d.color };
}

const ADMIN_TABLES: readonly TableName[] = [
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
];

export const ROLE_TABLES: Record<AppRole, readonly TableName[]> = {
  SUPER_ADMIN: ADMIN_TABLES,
  HOSPITAL_ADMIN: ADMIN_TABLES,
  DOCTOR: [
    "Organization", "Department", "StaffUser", "Patient", "Visit", "Bed", "Appointment",
    "ClinicalRecord", "ClinicalOrder", "InventoryItem", "Tariff", "Integration", "RealtimeEvent",
  ],
  NURSE: [
    "Organization", "Department", "StaffUser", "Patient", "Visit", "Bed", "Appointment",
    "ClinicalRecord", "ClinicalOrder", "InventoryItem", "Integration", "RealtimeEvent",
  ],
  PHARMACIST: [
    "Organization", "Department", "StaffUser", "Patient", "Visit", "ClinicalOrder",
    "InventoryItem", "Tariff", "Supplier", "PurchaseOrder", "Integration", "RealtimeEvent",
  ],
  LAB_TECHNICIAN: [
    "Organization", "Department", "StaffUser", "Patient", "Visit", "ClinicalOrder", "Integration", "RealtimeEvent",
  ],
  RADIOLOGIST: [
    "Organization", "Department", "StaffUser", "Patient", "Visit", "ClinicalOrder", "ClinicalRecord", "Integration", "RealtimeEvent",
  ],
  RECEPTIONIST: [
    "Organization", "Department", "StaffUser", "Patient", "Visit", "Bed", "Appointment", "CrmLead", "Tariff", "RealtimeEvent",
  ],
  CASHIER: [
    "Organization", "Department", "StaffUser", "Patient", "Visit", "Tariff", "Invoice", "InvoiceLine", "Integration", "RealtimeEvent",
  ],
  ACCOUNTANT: [
    "Organization", "Department", "StaffUser", "Patient", "Visit", "Tariff", "Invoice", "InvoiceLine",
    "Claim", "Supplier", "PurchaseOrder", "Integration", "ConfigSetting", "RealtimeEvent",
  ],
};

export function tablesForRole(role: AppRole): readonly TableName[] {
  return ROLE_TABLES[role] ?? ["Organization", "Department", "StaffUser", "RealtimeEvent"];
}

export const ACTION_PERMISSION: Record<ActionType, Permission> = {
  register_patient: "patients:write",
  update_patient: "patients:write",
  create_visit: "visits:write",
  update_visit_status: "visits:status",
  assign_bed: "beds:write",
  release_bed: "beds:write",
  book_appointment: "appointments:write",
  confirm_appointment: "appointments:write",
  create_order: "orders:create",
  result_order: "orders:result",
  add_emr_note: "emr:write",
  adjust_inventory: "inventory:write",
  create_invoice: "billing:write",
  record_payment: "billing:write",
  submit_claim: "claims:write",
  create_purchase_order: "procurement:write",
  update_setting: "settings:manage",
  sync_integration: "integrations:manage",
};

export function canPerformAction(role: AppRole, type: ActionType): boolean {
  return hasPermission(role, ACTION_PERMISSION[type]);
}

/** Fine-grained order-type scoping for result_order (LAB vs RADIOLOGY vs PHARMACY dispensing). */
export function canResultOrderType(role: AppRole, orderType: string): boolean {
  if (role === "SUPER_ADMIN" || role === "HOSPITAL_ADMIN") return true;
  const upper = orderType.toUpperCase();
  if (role === "LAB_TECHNICIAN") return upper === "LAB";
  if (role === "RADIOLOGIST") return upper === "RADIOLOGY";
  if (role === "PHARMACIST") return upper === "PHARMACY";
  return false;
}
