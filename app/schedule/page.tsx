import { redirect } from "next/navigation";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { AppointmentCalendar } from "@/component/modules/appointment-calendar";
import { requireViewer } from "@/lib/auth/dal";
import { canPerformAction } from "@/lib/auth/permissions";

export const instant = false;

export default async function SchedulePage() {
  const viewer = await requireViewer("/schedule");
  if (!viewer.activeOrgId || !["DOCTOR", "RECEPTIONIST"].includes(viewer.role)) redirect("/dashboard");
  return <ScopedShell>
    <AppointmentCalendar canBook={canPerformAction(viewer.role, "book_appointment")}
      canConfirm={canPerformAction(viewer.role, "confirm_appointment")} />
  </ScopedShell>;
}
