import { connection } from "next/server";
import { AppShell } from "@/component/shared/app-shell";
import { ExecutiveDashboard } from "@/component/dashboard/executive-dashboard";
import { getSnapshot } from "@/service";

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const snapshot = await getSnapshot();

  return <AppShell initialSnapshot={snapshot}><ExecutiveDashboard /></AppShell>;
}
