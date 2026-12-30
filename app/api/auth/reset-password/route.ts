import { runAuthHandler, str } from "@/lib/auth/api-helpers";
import { resetPassword } from "@/service/auth";

export async function POST(request: Request) {
  return runAuthHandler(request, async (body) => {
    const result = await resetPassword({
      identifier: str(body.identifier || body.email),
      code: str(body.code),
      newPassword: str(body.newPassword || body.password),
    });
    return { ok: true, ...result };
  });
}
