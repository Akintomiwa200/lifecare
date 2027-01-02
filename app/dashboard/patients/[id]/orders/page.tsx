import { PatientOrders } from "@/component/patients/patient-orders";
import { requirePatientSubpage } from "@/lib/auth/patient-page";

export const instant = false;

export default async function PatientOrdersPage({
  params,
  searchParams,
}: PageProps<"/dashboard/patients/[id]/orders">) {
  const { id } = await params;
  const query = await searchParams;
  await requirePatientSubpage("ClinicalOrder", id);
  return <PatientOrders patientId={id} initialNew={query.new === "1"} />;
}
