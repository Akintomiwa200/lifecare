import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getSnapshot } from "@/service";
import type { TableName } from "@/lib/domain/types";
import { requireViewer, viewerHasPermission } from "./dal";
import { tablesForRole } from "./permissions";

function assertHospitalPatientAccess(
  viewer: Awaited<ReturnType<typeof requireViewer>>,
  nextPath: string,
) {
  if (!viewer.activeOrgId || (!viewer.isSuperAdmin && viewer.activeOrgId !== viewer.orgId)) {
    redirect("/dashboard");
  }
  if (!tablesForRole(viewer.role).includes("Patient")) {
    redirect(viewer.isSuperAdmin ? "/dashboard/hospitals" : `/dashboard?next=${encodeURIComponent(nextPath)}`);
  }
}

/**
 * Server-side guard for the patient record layout. Resolves the patient strictly
 * inside viewer.activeOrgId and viewer.role's ROLE_TABLES scope; cross-tenant or
 * unknown IDs never resolve and trigger notFound().
 */
export async function requirePatientRecordContext(patientId: string) {
  await connection();
  const path = `/dashboard/patients/${encodeURIComponent(patientId)}`;
  const viewer = await requireViewer(path);
  assertHospitalPatientAccess(viewer, path);
  const snapshot = await getSnapshot(viewer.activeOrgId, viewer.role);
  const patient = snapshot.state.Patient.find((p) => p.id === patientId && p.orgId === viewer.activeOrgId);
  if (!patient) notFound();
  return { viewer, patient };
}

/**
 * Guard for individual patient subpages that surface a specific ROLE_TABLES table.
 * Redirects back to the patient overview when the role is not granted that table.
 */
export async function requirePatientSubpage(table: TableName | undefined, patientId: string) {
  await connection();
  const path = `/dashboard/patients/${encodeURIComponent(patientId)}`;
  const viewer = await requireViewer(path);
  assertHospitalPatientAccess(viewer, path);
  if (table && !tablesForRole(viewer.role).includes(table)) {
    redirect(`/dashboard/patients/${encodeURIComponent(patientId)}`);
  }
  return viewer;
}

export async function requirePatientDirectoryContext() {
  await connection();
  const viewer = await requireViewer("/dashboard/patients");
  assertHospitalPatientAccess(viewer, "/dashboard/patients");
  return viewer;
}

export async function requireNewAppointmentContext(search?: string) {
  const nextPath = `/modules/patient/online-registration/new${search ? `?${search}` : ""}`;
  await connection();
  const viewer = await requireViewer(nextPath);
  if (!viewer.activeOrgId || (!viewer.isSuperAdmin && viewer.activeOrgId !== viewer.orgId)) {
    redirect("/dashboard");
  }
  if (!viewerHasPermission(viewer, "appointments:write")) {
    redirect("/dashboard");
  }
  return viewer;
}
