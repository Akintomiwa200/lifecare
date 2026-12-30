import type { ReactNode } from "react";
import { connection } from "next/server";
import { requireViewer } from "@/lib/auth/dal";
import { getSnapshot } from "@/service";
import { listTenants } from "@/service/platform";
import type { TenantSummary } from "@/lib/auth/types";
import { AppShell } from "./app-shell";

/**
 * Server wrapper used by every protected dashboard & module page.
 * Re-checks session + tenant status on each request, scopes snapshot to the
 * viewer's active tenant and role, and mounts the role-aware shell.
 */
export async function ScopedShell({ children }: { children: ReactNode }) {
  await connection();
  const viewer = await requireViewer();
  const [snapshot, tenants] = await Promise.all([
    getSnapshot(viewer.activeOrgId, viewer.role),
    viewer.isSuperAdmin ? listTenants() : Promise.resolve([] as TenantSummary[]),
  ]);

  return (
    <AppShell initialSnapshot={snapshot} viewer={viewer} tenants={tenants}>
      {children}
    </AppShell>
  );
}
