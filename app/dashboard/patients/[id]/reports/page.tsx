import { PatientReports } from "@/component/patients/patient-reports";
import { requirePatientSubpage } from "@/lib/auth/patient-page";

export const instant = false;

export default async function PatientReportsPage({ params, searchParams }: PageProps<"/dashboard/patients/[id]/reports">) {
  const { id } = await params;
  const query = await searchParams;
  await requirePatientSubpage(undefined, id);
  return <PatientReports patientId={id} initialNote={typeof query.note === "string" ? query.note : undefined} />;
}
