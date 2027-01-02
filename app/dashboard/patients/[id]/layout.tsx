import { ScopedShell } from "@/component/shared/scoped-shell";
import { PatientRecordFrame } from "@/component/patients/patient-record-frame";
import { requirePatientRecordContext } from "@/lib/auth/patient-page";

export const instant = false;

export default async function PatientRecordLayout({
  children,
  params,
}: LayoutProps<"/dashboard/patients/[id]">) {
  const { id } = await params;
  const { patient } = await requirePatientRecordContext(id);

  return (
    <ScopedShell>
      <PatientRecordFrame patientId={patient.id}>{children}</PatientRecordFrame>
    </ScopedShell>
  );
}
