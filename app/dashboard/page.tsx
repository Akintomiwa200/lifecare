import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { RoleWorkspace } from "@/component/dashboard/role-workspace";
import { PlatformOverview } from "@/component/platform/platform-overview";
import { requireViewer } from "@/lib/auth/dal";
import { getPlatformOverview } from "@/service/platform";

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const viewer = await requireViewer();

  if (viewer.isSuperAdmin && !viewer.activeOrgId) {
    const overview = await getPlatformOverview();
    return (
      <ScopedShell>
        <PlatformOverview initialOverview={overview} />
      </ScopedShell>
    );
  }

  return (
    <ScopedShell>
      <RoleWorkspace />
    </ScopedShell>
  );
}
