import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { StaffClient } from "@/component/dashboard/staff-client";
import { requireViewer, viewerHasPermission } from "@/lib/auth/dal";
import { listManagedUsers, listTenants } from "@/service/platform";
import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";

export const instant = false;

export default async function StaffPage() {
  await connection();
  const viewer = await requireViewer("/dashboard/staff");
  if (!viewerHasPermission(viewer, "users:manage")) redirect("/dashboard");

  const targetOrgId = viewer.isSuperAdmin ? viewer.activeOrgId : viewer.orgId;
  const [allUsers, orgs, tenants] = await Promise.all([
    listManagedUsers(viewer),
    adapter.all("Organization"),
    viewer.isSuperAdmin ? listTenants() : Promise.resolve([]),
  ]);
  const orgRaw = targetOrgId ? orgs.find((o) => o.id === targetOrgId) : undefined;
  const organization = orgRaw ? normalizeOrganization(orgRaw) : null;
  const scopedUsers = targetOrgId ? allUsers.filter((u) => u.orgId === targetOrgId) : [];

  return (
    <ScopedShell>
      <StaffClient
        initialUsers={scopedUsers}
        organization={organization}
        hospitalOptions={tenants.map((t) => ({
          id: t.organization.id,
          name: t.organization.name,
          code: t.organization.code,
        }))}
        currentUserId={viewer.userId}
      />
    </ScopedShell>
  );
}
