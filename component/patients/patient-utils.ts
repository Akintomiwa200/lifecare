import type { Appointment, Patient, TableName } from "@/lib/domain/types";
import { tablesForRole } from "@/lib/auth/permissions";
import type { AppRole } from "@/lib/auth/roles";

export function patientFullName(p: Pick<Patient, "firstName" | "lastName">): string {
  return `${p.firstName} ${p.lastName}`.trim();
}

export function patientInitials(p: Pick<Patient, "firstName" | "lastName">): string {
  const a = p.firstName.trim().charAt(0);
  const b = p.lastName.trim().charAt(0);
  return `${a}${b}`.toUpperCase() || "PT";
}

export function patientAge(dateOfBirth: string | null, referenceIso: string): number | null {
  if (!dateOfBirth) return null;
  const birth = dateOfBirth.slice(0, 10);
  const ref = referenceIso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || ref.length < 10) return null;
  const years = Number(ref.slice(0, 4)) - Number(birth.slice(0, 4)) - (ref.slice(5) < birth.slice(5) ? 1 : 0);
  return years >= 0 && years < 150 ? years : null;
}

export function dateInputValue(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

export function matchesPatientAppointment(a: Appointment, p: Patient): boolean {
  if (a.orgId !== p.orgId) return false;
  if (a.patientId) return a.patientId === p.id;
  return Boolean(p.phone) && a.phone === p.phone;
}

export function patientHref(patientId: string, subpage?: string): string {
  const base = `/dashboard/patients/${encodeURIComponent(patientId)}`;
  return subpage ? `${base}/${subpage}` : base;
}

export type PatientSectionKey = "overview" | "appointments" | "visits" | "records" | "orders" | "billing";

export function patientSectionsForRole(role: AppRole): { key: PatientSectionKey; label: string; subpage?: string; table?: TableName }[] {
  const allowed = new Set(tablesForRole(role));
  const all: { key: PatientSectionKey; label: string; subpage?: string; table?: TableName }[] = [
    { key: "overview", label: "Overview" },
    { key: "appointments", label: "Appointments", subpage: "appointments", table: "Appointment" },
    { key: "visits", label: "Visits & admissions", subpage: "visits", table: "Visit" },
    { key: "records", label: "Medical records", subpage: "records", table: "ClinicalRecord" },
    { key: "orders", label: "Orders & results", subpage: "orders", table: "ClinicalOrder" },
    { key: "billing", label: "Billing & payments", subpage: "billing", table: "Invoice" },
  ];
  return all.filter((s) => !s.table || allowed.has(s.table));
}
