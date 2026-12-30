import { runAuthHandler, str } from "@/lib/auth/api-helpers";
import { requestLoginCode, verifyLoginCode } from "@/service/auth";

export async function POST(request: Request) {
  return runAuthHandler(request, async (body) => {
    const action = body.action === "verify" ? "verify" : "request";
    if (action === "request") {
      const result = await requestLoginCode({ identifier: str(body.identifier || body.email) });
      return { ok: true, ...result };
    }
    const result = await verifyLoginCode({
      identifier: str(body.identifier || body.email),
      code: str(body.code),
    });
    return { ok: true, ...result };
  });
}
