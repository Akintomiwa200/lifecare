"use client";

import type { ReactNode } from "react";
import { DashboardShell } from "../dashboard/dashboard-shell";
import { LiveProvider } from "./live-provider";
import type { Snapshot } from "@/lib/domain/types";
import type { TenantSummary, Viewer } from "@/lib/auth/types";

export function AppShell({
  initialSnapshot,
  viewer,
  tenants = [],
  children,
}: {
  initialSnapshot: Snapshot;
  viewer: Viewer;
  tenants?: TenantSummary[];
  children: ReactNode;
}) {
  return (
    <LiveProvider initialSnapshot={initialSnapshot} initialViewer={viewer}>
      <DashboardShell tenants={tenants}>{children}</DashboardShell>
    </LiveProvider>
  );
}
