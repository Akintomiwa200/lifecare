import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { AuditClient } from "@/component/dashboard/audit-client";
import { requireViewer, viewerHasPermission } from "@/lib/auth/dal";
import { listAuditEvents, listTenants } from "@/service/platform";

export const instant = false;

export default async function AuditPage() {
  await connection();
  const viewer = await requireViewer("/dashboard/audit");
  if (!viewerHasPermission(viewer, "audit:view")) redirect("/dashboard");

  const [events, tenants] = await Promise.all([
    listAuditEvents(viewer, 300),
    viewer.isSuperAdmin ? listTenants() : Promise.resolve([]),
  ]);
  const hospitalNames: Record<string, string> = {};
  for (const t of tenants) hospitalNames[t.organization.id] = t.organization.name;

  return (
    <ScopedShell>
      <AuditClient initialEvents={events} isSuperAdmin={viewer.isSuperAdmin} hospitalNames={hospitalNames} />
    </ScopedShell>
  );
}
