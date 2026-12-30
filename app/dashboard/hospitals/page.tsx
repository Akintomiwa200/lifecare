import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { TenantsClient } from "@/component/platform/tenants-client";
import { requireViewer, viewerHasPermission } from "@/lib/auth/dal";
import { listTenants } from "@/service/platform";

export const instant = false;

export default async function HospitalsPage() {
  await connection();
  const viewer = await requireViewer("/dashboard/hospitals");
  if (!viewerHasPermission(viewer, "platform:manage")) redirect("/dashboard");

  const tenants = await listTenants();
  return (
    <ScopedShell>
      <TenantsClient initialTenants={tenants} />
    </ScopedShell>
  );
}
