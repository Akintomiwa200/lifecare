import { PatientAppointments } from "@/component/patients/patient-appointments";
import { requirePatientSubpage } from "@/lib/auth/patient-page";

export const instant = false;

export default async function PatientAppointmentsPage({
  params,
}: PageProps<"/dashboard/patients/[id]/appointments">) {
  const { id } = await params;
  await requirePatientSubpage("Appointment", id);
  return <PatientAppointments patientId={id} />;
}
