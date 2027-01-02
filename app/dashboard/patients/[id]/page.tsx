import { PatientOverview } from "@/component/patients/patient-overview";

export const instant = false;

export default async function PatientOverviewPage({
  params,
  searchParams,
}: PageProps<"/dashboard/patients/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  return <PatientOverview patientId={id} initialEdit={query.edit === "1"} />;
}
