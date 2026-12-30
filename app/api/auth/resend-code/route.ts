import { runAuthHandler, str } from "@/lib/auth/api-helpers";
import type { CodePurpose } from "@/lib/auth/store";
import { resendCode } from "@/service/auth";

export async function POST(request: Request) {
  return runAuthHandler(request, async (body) => {
    const rawPurpose = str(body.purpose, "SIGNUP");
    const purpose: CodePurpose =
      rawPurpose === "PASSWORD_RESET" || rawPurpose === "LOGIN_OTP" ? rawPurpose : "SIGNUP";
    const result = await resendCode({
      purpose,
      identifier: str(body.identifier || body.email),
    });
    return { ok: true, ...result };
  });
}
