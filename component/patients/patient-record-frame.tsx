import type { ReactNode } from "react";

export function PatientRecordFrame({ children }: { patientId: string; children: ReactNode }) {
  return <>{children}</>;
}
