import { ScopedShell } from "@/component/shared/scoped-shell";
import { NewAppointmentPage } from "@/component/patients/new-appointment-page";
import { requireNewAppointmentContext } from "@/lib/auth/patient-page";

export const instant = false;

export default async function NewAppointmentRoute({
  searchParams,
}: PageProps<"/modules/patient/online-registration/new">) {
  const params = await searchParams;
  const initialPatientId = typeof params.patientId === "string" ? params.patientId : "";
  const returnTo = typeof params.returnTo === "string" ? params.returnTo : undefined;

  const qs = new URLSearchParams();
  if (initialPatientId) qs.set("patientId", initialPatientId);
  if (returnTo) qs.set("returnTo", returnTo);
  await requireNewAppointmentContext(qs.toString());

  return (
    <ScopedShell>
      <NewAppointmentPage initialPatientId={initialPatientId} returnTo={returnTo} />
    </ScopedShell>
  );
}
