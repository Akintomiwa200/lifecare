import { PatientVisits } from "@/component/patients/patient-visits";
import { requirePatientSubpage } from "@/lib/auth/patient-page";

export const instant = false;

export default async function PatientVisitsPage({
  params,
  searchParams,
}: PageProps<"/dashboard/patients/[id]/visits">) {
  const { id } = await params;
  const query = await searchParams;
  await requirePatientSubpage("Visit", id);
  return <PatientVisits patientId={id} initialNew={query.new === "1"} />;
}
