import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { logoutCurrentSession } from "@/service/auth";

export async function POST() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  await logoutCurrentSession(token);
  return Response.json({ ok: true, message: "Signed out." });
}
