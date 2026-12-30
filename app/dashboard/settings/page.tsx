import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { SettingsClient } from "@/component/platform/settings-client";
import { requireViewer, viewerHasPermission } from "@/lib/auth/dal";
import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";

export const instant = false;

export default async function SettingsPage() {
  await connection();
  const viewer = await requireViewer("/dashboard/settings");
  if (!viewerHasPermission(viewer, "tenant:manage")) redirect("/dashboard");

  const targetOrgId = viewer.isSuperAdmin ? viewer.activeOrgId : viewer.orgId;
  const orgs = await adapter.all("Organization");
  const raw = targetOrgId ? orgs.find((o) => o.id === targetOrgId) : undefined;
  const organization = raw ? normalizeOrganization(raw) : null;

  return (
    <ScopedShell>
      <SettingsClient organization={organization} isSuperAdmin={viewer.isSuperAdmin} />
    </ScopedShell>
  );
}
