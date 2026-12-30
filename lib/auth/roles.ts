export const APP_ROLES = [
  "SUPER_ADMIN",
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "NURSE",
  "PHARMACIST",
  "LAB_TECHNICIAN",
  "RADIOLOGIST",
  "RECEPTIONIST",
  "CASHIER",
  "ACCOUNTANT",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type HospitalRole = Exclude<AppRole, "SUPER_ADMIN">;

export const HOSPITAL_ROLES: readonly HospitalRole[] = APP_ROLES.filter(
  (role): role is HospitalRole => role !== "SUPER_ADMIN",
);

/** Roles a staff member may self-select when joining an existing hospital by code. */
export const SELF_SIGNUP_ROLES: readonly HospitalRole[] = [
  "DOCTOR",
  "NURSE",
  "PHARMACIST",
  "LAB_TECHNICIAN",
  "RADIOLOGIST",
  "RECEPTIONIST",
  "CASHIER",
  "ACCOUNTANT",
];

export const ROLE_LABELS: Record<AppRole, string> = {
  SUPER_ADMIN: "Super Admin (Software Owner)",
  HOSPITAL_ADMIN: "Hospital Administrator",
  DOCTOR: "Doctor / Clinician",
  NURSE: "Nurse",
  PHARMACIST: "Pharmacist",
  LAB_TECHNICIAN: "Lab Technician",
  RADIOLOGIST: "Radiologist",
  RECEPTIONIST: "Receptionist / Front Desk",
  CASHIER: "Cashier",
  ACCOUNTANT: "Accountant / Finance",
};

export const ROLE_SHORT_LABELS: Record<AppRole, string> = {
  SUPER_ADMIN: "Super Admin",
  HOSPITAL_ADMIN: "Hospital Admin",
  DOCTOR: "Doctor",
  NURSE: "Nurse",
  PHARMACIST: "Pharmacist",
  LAB_TECHNICIAN: "Lab Tech",
  RADIOLOGIST: "Radiologist",
  RECEPTIONIST: "Receptionist",
  CASHIER: "Cashier",
  ACCOUNTANT: "Accountant",
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  SUPER_ADMIN:
    "Owns the Lifecare SaaS platform. Manages hospital tenants, plans, subscriptions, global accounts and cross-tenant audit; can enter any hospital context.",
  HOSPITAL_ADMIN:
    "Owns hospital operations within their tenant. Manages staff accounts, role assignments, approvals, settings, subscriptions and all hospital modules.",
  DOCTOR:
    "Clinical care delivery: consultations, EMR documentation, clinical/lab/imaging orders, visit progression and ward care.",
  NURSE:
    "Bedside and ward care: triage notes, nursing documentation, bed assignment/turnover, visit status and patient intake.",
  PHARMACIST:
    "Medication dispensing, pharmacy stock movements, drug inventory control and pharmaceutical procurement.",
  LAB_TECHNICIAN:
    "Laboratory order processing, returning lab test results, LIS bridge synchronisation and patient sample lookup.",
  RADIOLOGIST:
    "Radiology/imaging worklist, reporting imaging results, RIS bridge synchronisation and clinical history review.",
  RECEPTIONIST:
    "Front-desk patient registration, admissions intake, appointment booking/confirmation, CRM leads and bed allocation.",
  CASHIER:
    "Patient billing, issuing invoices from tariffs, posting payments and managing outstanding balances.",
  ACCOUNTANT:
    "Revenue cycle, insurance claims, tariffs, supplier purchase orders, financial ERP sync and financial analytics.",
};

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);
}

export function isHospitalRole(value: unknown): value is HospitalRole {
  return isAppRole(value) && value !== "SUPER_ADMIN";
}

/** Maps legacy Ksatria StaffUser.job titles onto Lifecare RBAC roles. */
export function resolveAppRole(rawRole: string | null | undefined): AppRole {
  if (!rawRole) return "RECEPTIONIST";
  const upper = rawRole.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (isAppRole(upper)) return upper;

  if (
    [
      "PLATFORM_ADMIN",
      "SYSTEM_OWNER",
      "SUPERUSER",
    ].includes(upper)
  ) {
    return "SUPER_ADMIN";
  }
  if (
    [
      "CHIEF_MEDICAL_OFFICER",
      "MEDICAL_DIRECTOR",
      "CARDIOLOGIST",
      "PAEDIATRICIAN",
      "PEDIATRICIAN",
      "EMERGENCY_PHYSICIAN",
      "OBSTETRICIAN",
      "GYNECOLOGIST",
      "SURGEON",
      "CONSULTANT",
      "CONSULTANT_PHYSICIAN",
      "MEDICAL_OFFICER",
      "PHYSICIAN",
      "CLINICIAN",
      "HOUSE_OFFICER",
    ].includes(upper)
  ) {
    return "DOCTOR";
  }
  if (["HEAD_NURSE", "MATRON", "CHARGE_NURSE", "NURSING_OFFICER", "NURSE_PRACTITIONER"].includes(upper)) {
    return "NURSE";
  }
  if (["CHIEF_PHARMACIST", "PHARMACY_TECHNICIAN", "DISPENSER"].includes(upper)) {
    return "PHARMACIST";
  }
  if (["MEDICAL_LAB_SCIENTIST", "LAB_SCIENTIST", "LAB_TECH", "LABORATORY_TECHNICIAN", "BIOLOGIST"].includes(upper)) {
    return "LAB_TECHNICIAN";
  }
  if (["RADIOGRAPHER", "IMAGING_TECHNICIAN", "SONOGRAPHER"].includes(upper)) {
    return "RADIOLOGIST";
  }
  if (["FRONT_DESK", "FRONT_DESK_OFFICER", "ADMISSIONS_OFFICER", "REGISTRATION_OFFICER", "CRM_OFFICER"].includes(upper)) {
    return "RECEPTIONIST";
  }
  if (["BILLING_OFFICER", "BILLING_CASHIER", "TILL_OPERATOR"].includes(upper)) {
    return "CASHIER";
  }
  if (["BILLING_MANAGER", "FINANCE_MANAGER", "CHIEF_ACCOUNTANT", "ACCOUNTS_OFFICER", "ACCOUNT_OFFICER", "FINANCE_OFFICER"].includes(upper)) {
    return "ACCOUNTANT";
  }
  if (["HOSPITAL_ADMINISTRATOR", "HOSPITAL_MANAGER", "ADMIN_MANAGER", "ADMINISTRATOR"].includes(upper)) {
    return "HOSPITAL_ADMIN";
  }

  if (upper.includes("SUPER_ADMIN")) return "SUPER_ADMIN";
  if (upper.includes("ADMIN") || upper.includes("MANAGER") && upper.includes("HOSPITAL")) return "HOSPITAL_ADMIN";
  if (upper.includes("NURSE")) return "NURSE";
  if (upper.includes("PHARM")) return "PHARMACIST";
  if (upper.includes("RADIO") || upper.includes("IMAG")) return "RADIOLOGIST";
  if (upper.includes("LAB")) return "LAB_TECHNICIAN";
  if (upper.includes("DOCTOR") || upper.includes("PHYSICIAN") || upper.includes("CARDIO") || upper.includes("SURGEON")) return "DOCTOR";
  if (upper.includes("CASH") || upper.includes("BILL")) return "CASHIER";
  if (upper.includes("ACC") || upper.includes("FIN")) return "ACCOUNTANT";
  return "RECEPTIONIST";
}
