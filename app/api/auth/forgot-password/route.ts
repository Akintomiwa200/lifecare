import { runAuthHandler, str } from "@/lib/auth/api-helpers";
import { forgotPassword } from "@/service/auth";

export async function POST(request: Request) {
  return runAuthHandler(request, async (body) => {
    const result = await forgotPassword({ identifier: str(body.identifier || body.email) });
    return { ok: true, ...result };
  });
}
