import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { AppointmentsWorkspace } from "@/component/modules/appointments-workspace";
import { requireViewer, viewerCanAccessModule } from "@/lib/auth/dal";
import { canPerformAction } from "@/lib/auth/permissions";

export const instant = false;

export default async function AppointmentReportsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const viewer = await requireViewer();
  if (!viewerCanAccessModule(viewer, "online-registration") || !viewer.activeOrgId) {
    redirect("/modules/patient/online-registration");
  }
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "all";
  const start = typeof params.start === "string" ? params.start : "";
  const end = typeof params.end === "string" ? params.end : "";
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const slice = datePattern.test(start) && datePattern.test(end) && start < end ? { start, end } : null;
  return <ScopedShell>
    <AppointmentsWorkspace listOnly initialFilter={status} initialSlice={slice}
      canBook={canPerformAction(viewer.role, "book_appointment")}
      canConfirm={canPerformAction(viewer.role, "confirm_appointment")} />
  </ScopedShell>;
}
