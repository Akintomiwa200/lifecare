import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { RolesMatrix } from "@/component/dashboard/roles-matrix";

export const instant = false;

export default async function RolesPage() {
  await connection();
  return (
    <ScopedShell>
      <RolesMatrix />
    </ScopedShell>
  );
}
