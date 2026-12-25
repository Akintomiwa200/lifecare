export type DomainId = "patient" | "clinical" | "it-core" | "commercial";

export type ModuleDefinition = {
  slug: string;
  name: string;
  domain: DomainId;
  description: string;
  icon: string;
  tables: readonly string[];
  accent: string;
};

export type DomainDefinition = {
  id: DomainId;
  name: string;
  shortName: string;
  description: string;
  color: string;
  modules: readonly ModuleDefinition[];
};

const domainInfo: Record<
  DomainId,
  { name: string; shortName: string; description: string; color: string }
> = {
  patient: {
    name: "Patient Administration",
    shortName: "Administration",
    description:
      "Patient identity, registration, beds, pharmacy, catalogue, warehouse, and healthcare CRM.",
    color: "#0d9488",
  },
  clinical: {
    name: "Clinical Domain (EMR & Care Delivery)",
    shortName: "Clinical",
    description:
      "Inpatient and outpatient care delivery with integrated EMR, orders, diagnostics, and multidisciplinary documentation.",
    color: "#2563eb",
  },
  "it-core": {
    name: "IT Core",
    shortName: "IT Core",
    description:
      "Security, interoperability, configuration, integrations, DevOps, migration, and analytics foundation.",
    color: "#7c3aed",
  },
  commercial: {
    name: "Commercial",
    shortName: "Commercial",
    description:
      "Tariffs, billing, claims, purchasing, suppliers, and revenue cycle reporting.",
    color: "#d97706",
  },
};

type ModuleSeed = Omit<ModuleDefinition, "domain" | "accent"> & {
  domain: DomainId;
};

const moduleSeeds: readonly ModuleSeed[] = [
  // Patient Administration
  {
    slug: "patient-profile",
    name: "Patient Profile",
    domain: "patient",
    description: "Master patient index, demographics, and medical history.",
    icon: "Users",
    tables: ["Patient"],
  },
  {
    slug: "pharmacy",
    name: "Pharmacy",
    domain: "patient",
    description: "Dispensing queue, stock allocation, and prescription fulfillment.",
    icon: "Pill",
    tables: ["InventoryItem", "ClinicalOrder"],
  },
  {
    slug: "catalogue",
    name: "Catalogue",
    domain: "patient",
    description: "Standardised clinical and non-clinical service catalogue.",
    icon: "ListChecks",
    tables: ["Tariff", "InventoryItem"],
  },
  {
    slug: "bed-management",
    name: "Bed Management",
    domain: "patient",
    description: "Live ward occupancy, bed assignment, and turnover status.",
    icon: "BedDouble",
    tables: ["Bed", "Visit"],
  },
  {
    slug: "registration",
    name: "Registration",
    domain: "patient",
    description: "Front-desk admissions, visit numbers, and triage intake.",
    icon: "ClipboardPlus",
    tables: ["Visit", "Patient"],
  },
  {
    slug: "warehouse-inventory",
    name: "Warehouse & Inventory",
    domain: "patient",
    description: "Stock levels, reorder alerts, locations, and expiry tracking.",
    icon: "Warehouse",
    tables: ["InventoryItem"],
  },
  {
    slug: "online-registration",
    name: "Online Registration",
    domain: "patient",
    description: "Digital appointment booking and channel confirmation.",
    icon: "CalendarCheck",
    tables: ["Appointment"],
  },
  {
    slug: "healthcare-crm",
    name: "Healthcare CRM",
    domain: "patient",
    description: "Lead capture, Patient engagement, and conversion pipeline.",
    icon: "HeartHandshake",
    tables: ["CrmLead"],
  },

  // Clinical Domain
  {
    slug: "critical-care",
    name: "Critical Care",
    domain: "clinical",
    description: "ICU monitoring, STAT orders, and critical vitals documentation.",
    icon: "Activity",
    tables: ["Visit", "ClinicalOrder", "ClinicalRecord"],
  },
  {
    slug: "diagnostic-support",
    name: "Diagnostic Support",
    domain: "clinical",
    description: "Laboratory and imaging order coordination with LIS/RIS results.",
    icon: "Microscope",
    tables: ["ClinicalOrder"],
  },
  {
    slug: "emergency",
    name: "Emergency",
    domain: "clinical",
    description: "Emergency triage queue, acuity levels, and rapid disposition.",
    icon: "Siren",
    tables: ["Visit", "ClinicalOrder"],
  },
  {
    slug: "electronic-medical-record",
    name: "Electronic Medical Record",
    domain: "clinical",
    description: "Unified clinical notes, diagnoses, treatment plans, and vitals.",
    icon: "FileHeart",
    tables: ["ClinicalRecord", "Visit"],
  },
  {
    slug: "outpatient",
    name: "Outpatient",
    domain: "clinical",
    description: "Consultation workflow and outpatient visit tracking.",
    icon: "Stethoscope",
    tables: ["Visit", "Appointment"],
  },
  {
    slug: "operating-theatre",
    name: "Operating Theatre",
    domain: "clinical",
    description: "Scheduling, procedure documentation, and theatre utilization.",
    icon: "Scissors",
    tables: ["ClinicalOrder", "Visit"],
  },
  {
    slug: "delivery-room",
    name: "Delivery Room",
    domain: "clinical",
    description: "Maternity admissions, delivery notes, and newborn records.",
    icon: "Baby",
    tables: ["Visit", "ClinicalRecord"],
  },
  {
    slug: "inpatient",
    name: "Inpatient",
    domain: "clinical",
    description: "Admitted patient care, ward rounds, and discharge planning.",
    icon: "Building2",
    tables: ["Visit", "Bed"],
  },

  // IT Core
  {
    slug: "analytics",
    name: "Analytics",
    domain: "it-core",
    description: "Operational, clinical, and financial indicators in real time.",
    icon: "BarChart3",
    tables: ["RealtimeEvent", "Invoice", "Visit"],
  },
  {
    slug: "configuration",
    name: "Configuration",
    domain: "it-core",
    description: "Tenant settings, feature flags, and workflow parameters.",
    icon: "Settings2",
    tables: ["ConfigSetting", "Department"],
  },
  {
    slug: "security",
    name: "Security",
    domain: "it-core",
    description: "Access control, audit trail, and role activity monitoring.",
    icon: "ShieldCheck",
    tables: ["StaffUser", "RealtimeEvent"],
  },
  {
    slug: "data-migration",
    name: "Data Migration",
    domain: "it-core",
    description: "Import pipelines, mapping checks, and migration audit status.",
    icon: "DatabaseBackup",
    tables: ["Integration", "RealtimeEvent"],
  },
  {
    slug: "dev-ops",
    name: "Dev Ops",
    domain: "it-core",
    description: "Service health, integration endpoints, and deployment readiness.",
    icon: "ServerCog",
    tables: ["Integration", "ConfigSetting"],
  },
  {
    slug: "financial-integration",
    name: "Financial Integration",
    domain: "it-core",
    description: "ERP, accounting, and payment gateway synchronization.",
    icon: "Landmark",
    tables: ["Integration", "Invoice"],
  },
  {
    slug: "lis-integration",
    name: "LIS Integration",
    domain: "it-core",
    description: "Laboratory Information System message exchange and results.",
    icon: "FlaskConical",
    tables: ["Integration", "ClinicalOrder"],
  },
  {
    slug: "ris-integration",
    name: "RIS Integration",
    domain: "it-core",
    description: "Radiology Information System studies, reports, and modalities.",
    icon: "ScanLine",
    tables: ["Integration", "ClinicalOrder"],
  },

  // Commercial
  {
    slug: "purchasing",
    name: "Purchasing",
    domain: "commercial",
    description: "Purchase orders, supplier management, and procurement approvals.",
    icon: "ShoppingCart",
    tables: ["PurchaseOrder", "Supplier"],
  },
  {
    slug: "cashier-patient-billing",
    name: "Cashier & Patient Billing",
    domain: "commercial",
    description: "Invoices, payments, outstanding balances, and receipts.",
    icon: "Receipt",
    tables: ["Invoice", "InvoiceLine"],
  },
  {
    slug: "claim",
    name: "Claim",
    domain: "commercial",
    description: "Insurance claim submission, follow-up, and reimbursement.",
    icon: "FileCheck2",
    tables: ["Claim", "Invoice"],
  },
  {
    slug: "tariff-management",
    name: "Tariff Management",
    domain: "commercial",
    description: "Service pricing, package rules, and price version control.",
    icon: "Tags",
    tables: ["Tariff"],
  },
  {
    slug: "dashboard",
    name: "Dashboard",
    domain: "commercial",
    description: "Executive KPIs, revenue cycle, and enterprise reporting.",
    icon: "LayoutDashboard",
    tables: ["Invoice", "Visit", "RealtimeEvent"],
  },
];

export const DOMAINS: readonly DomainDefinition[] = (
  Object.keys(domainInfo) as DomainId[]
).map((id) => ({
  id,
  ...domainInfo[id],
  modules: moduleSeeds
    .filter((module) => module.domain === id)
    .map((module) => ({ ...module, accent: domainInfo[id].color })),
}));

export const MODULES: readonly ModuleDefinition[] = DOMAINS.flatMap(
  (domain) => domain.modules,
);

export const MODULE_BY_SLUG = new Map(MODULES.map((m) => [m.slug, m]));

export function getModule(slug: string): ModuleDefinition | undefined {
  return MODULE_BY_SLUG.get(slug);
}

export function getDomain(id: string): DomainDefinition | undefined {
  return DOMAINS.find((d) => d.id === id);
}
