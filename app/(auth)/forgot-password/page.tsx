import { connection } from "next/server";
import { ForgotPasswordForm } from "@/component/auth/forgot-password-form";

export const instant = false;

export default async function ForgotPasswordPage() {
  await connection();
  return <ForgotPasswordForm />;
}
