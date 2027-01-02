import { PatientBilling } from "@/component/patients/patient-billing";
import { requirePatientSubpage } from "@/lib/auth/patient-page";

export const instant = false;

export default async function PatientBillingPage({
  params,
  searchParams,
}: PageProps<"/dashboard/patients/[id]/billing">) {
  const { id } = await params;
  const query = await searchParams;
  await requirePatientSubpage("Invoice", id);
  return <PatientBilling patientId={id} initialNew={query.new === "1"} />;
}
