"use client";

import type { ReactNode } from "react";
import { DashboardShell } from "../dashboard/dashboard-shell";
import { LiveProvider } from "./live-provider";
import type { Snapshot } from "@/lib/domain/types";

export function AppShell({
  initialSnapshot,
  children,
}: {
  initialSnapshot: Snapshot;
  children: ReactNode;
}) {
  return (
    <LiveProvider initialSnapshot={initialSnapshot}>
      <DashboardShell>{children}</DashboardShell>
    </LiveProvider>
  );
}
