import { runAuthHandler, str } from "@/lib/auth/api-helpers";
import { verifySignupCode } from "@/service/auth";

export async function POST(request: Request) {
  return runAuthHandler(request, async (body) => {
    const result = await verifySignupCode({
      email: str(body.email),
      code: str(body.code),
    });
    return result;
  });
}
