import { Suspense } from "react";
import { AuthShell } from "@/component/auth/auth-shell";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#eceef2]" />}>
      <AuthShell>{children}</AuthShell>
    </Suspense>
  );
}
