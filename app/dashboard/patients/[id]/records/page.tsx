import { PatientRecords } from "@/component/patients/patient-records";
import { requirePatientSubpage } from "@/lib/auth/patient-page";

export const instant = false;

export default async function PatientRecordsPage({
  params,
  searchParams,
}: PageProps<"/dashboard/patients/[id]/records">) {
  const { id } = await params;
  const query = await searchParams;
  await requirePatientSubpage("ClinicalRecord", id);
  return <PatientRecords patientId={id} initialNew={query.new === "1"} />;
}
