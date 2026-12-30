import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentViewer } from "@/lib/auth/dal";
import { LoginForm } from "@/component/auth/login-form";

export const instant = false;

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  await connection();
  const viewer = await getCurrentViewer();
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;

  if (viewer) {
    // If user explicitly asked to switch accounts via reason param, still allow showing login? Default: go to dashboard.
    redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
  }

  const reason = typeof sp.reason === "string" ? sp.reason : undefined;
  const message = typeof sp.message === "string" ? sp.message : undefined;

  return <LoginForm nextPath={next} reason={reason} notice={message} />;
}
