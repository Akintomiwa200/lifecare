import { connection } from "next/server";
import { AppShell } from "@/component/app-shell";
import { ExecutiveDashboard } from "@/component/executive-dashboard";
import { getSnapshot } from "@/service";

export const instant = false;

export default async function HomePage() {
  await connection();
  const snapshot = await getSnapshot();

  return (
    <AppShell initialSnapshot={snapshot}>
      <ExecutiveDashboard />
    </AppShell>
  );
}
