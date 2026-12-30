import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { UsersClient } from "@/component/platform/users-client";
import { requireViewer, viewerHasPermission } from "@/lib/auth/dal";
import { listManagedUsers, listTenants } from "@/service/platform";

export const instant = false;

export default async function GlobalUsersPage() {
  await connection();
  const viewer = await requireViewer("/dashboard/users");
  if (!viewerHasPermission(viewer, "platform:manage")) redirect("/dashboard");

  const [users, tenants] = await Promise.all([listManagedUsers(viewer), listTenants()]);
  return (
    <ScopedShell>
      <UsersClient initialUsers={users} tenants={tenants} />
    </ScopedShell>
  );
}
