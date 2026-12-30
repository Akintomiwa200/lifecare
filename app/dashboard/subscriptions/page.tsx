import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { SubscriptionsClient } from "@/component/platform/subscriptions-client";
import { requireViewer, viewerHasPermission } from "@/lib/auth/dal";
import { listTenants } from "@/service/platform";
import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";

export const instant = false;

export default async function SubscriptionsPage() {
  await connection();
  const viewer = await requireViewer("/dashboard/subscriptions");
  const isPlatform = viewerHasPermission(viewer, "platform:manage");
  if (!isPlatform && !viewerHasPermission(viewer, "tenant:manage")) redirect("/dashboard");

  const [tenants, orgs, staff] = await Promise.all([
    isPlatform ? listTenants() : Promise.resolve([]),
    adapter.all("Organization"),
    adapter.all("StaffUser"),
  ]);
  const targetOrgId = viewer.isSuperAdmin ? viewer.activeOrgId : viewer.orgId;
  const rawOrg = targetOrgId ? orgs.find((o) => o.id === targetOrgId) : undefined;
  const organization = rawOrg ? normalizeOrganization(rawOrg) : null;
  const activeStaffCount = targetOrgId
    ? staff.filter((s) => s.orgId === targetOrgId && s.status === "ACTIVE").length
    : 0;

  const mode = isPlatform && !(viewer.isSuperAdmin && organization) ? "platform" : "tenant";

  return (
    <ScopedShell>
      <SubscriptionsClient
        mode={mode}
        tenants={tenants}
        organization={organization}
        activeStaffCount={activeStaffCount}
      />
    </ScopedShell>
  );
}
