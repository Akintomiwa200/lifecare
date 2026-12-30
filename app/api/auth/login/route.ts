import { runAuthHandler, str } from "@/lib/auth/api-helpers";
import { loginWithPassword } from "@/service/auth";

export async function POST(request: Request) {
  return runAuthHandler(request, async (body) => {
    const result = await loginWithPassword({
      identifier: str(body.identifier || body.email),
      password: str(body.password),
    });
    return { ok: true, ...result };
  });
}
