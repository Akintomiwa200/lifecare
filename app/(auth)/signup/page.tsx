import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentViewer } from "@/lib/auth/dal";
import { SignupForm } from "@/component/auth/signup-form";

export const instant = false;

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  await connection();
  const viewer = await getCurrentViewer();
  if (viewer) redirect("/dashboard");

  const sp = await searchParams;
  const initialMode = sp.mode === "staff" ? "staff" : "hospital";
  const initialCode = typeof sp.code === "string" ? sp.code : "";
  const initialEmail = typeof sp.email === "string" ? sp.email : "";
  const googleNoAccount = sp.google === "no_account";

  return (
    <SignupForm
      initialMode={initialMode}
      initialCode={initialCode}
      initialEmail={initialEmail}
      initialPlan={typeof sp.plan === "string" ? sp.plan : undefined}
      googleNoAccount={googleNoAccount}
    />
  );
}
