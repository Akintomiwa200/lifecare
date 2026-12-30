import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { AccountClient } from "@/component/dashboard/account-client";

export const instant = false;

export default async function AccountPage() {
  await connection();
  return (
    <ScopedShell>
      <AccountClient />
    </ScopedShell>
  );
}
