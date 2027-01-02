import { ScopedShell } from "@/component/shared/scoped-shell";
import { PatientDirectory } from "@/component/patients/patient-directory";
import { requirePatientDirectoryContext } from "@/lib/auth/patient-page";

export const instant = false;

export default async function PatientDirectoryPage({
  searchParams,
}: PageProps<"/dashboard/patients">) {
  await requirePatientDirectoryContext();
  const params = await searchParams;

  return (
    <ScopedShell>
      <PatientDirectory initialNew={params.new === "1"} />
    </ScopedShell>
  );
}
