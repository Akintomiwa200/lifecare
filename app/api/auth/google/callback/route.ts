import { NextResponse } from "next/server";
import {
  clearGoogleOAuthCookie,
  exchangeGoogleCodeForProfile,
  isGoogleOAuthConfigured,
  readGoogleOAuthCookie,
  resolveAppOrigin,
  statesMatch,
} from "@/lib/auth/google";
import { safeRedirectPath } from "@/lib/auth/format";
import { AuthFlowError, loginWithGoogleProfile } from "@/service/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = resolveAppOrigin(request.url);
  const tx = await readGoogleOAuthCookie();
  await clearGoogleOAuthCookie();

  const redirectLogin = (errorCode: string, message?: string) => {
    const target = new URL("/login", origin);
    target.searchParams.set("error", errorCode);
    if (message) target.searchParams.set("message", message);
    return NextResponse.redirect(target);
  };

  if (!isGoogleOAuthConfigured()) {
    return redirectLogin("google_not_configured");
  }

  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    return redirectLogin(oauthError === "access_denied" ? "google_cancelled" : "google_failed");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state || !tx || !statesMatch(tx.state, state)) {
    return redirectLogin("google_invalid_state");
  }

  try {
    const profile = await exchangeGoogleCodeForProfile({
      code,
      codeVerifier: tx.codeVerifier,
      redirectUri: tx.redirectUri,
      expectedNonce: tx.nonce,
    });

    const result = await loginWithGoogleProfile({
      email: profile.email,
      emailVerified: profile.emailVerified,
      name: profile.name,
    });

    const destination = safeRedirectPath(tx.nextPath || result.redirectTo, "/dashboard");
    return NextResponse.redirect(new URL(destination, origin));
  } catch (error) {
    if (error instanceof AuthFlowError) {
      if (error.code === "GOOGLE_NO_ACCOUNT") {
        const signupUrl = new URL("/signup", origin);
        signupUrl.searchParams.set("google", "no_account");
        const emailMatch = error.message.match(/registered for ([^\s]+?)\./i);
        if (emailMatch?.[1]) signupUrl.searchParams.set("email", emailMatch[1]);
        return NextResponse.redirect(signupUrl);
      }
      return redirectLogin("google_auth_denied", error.message);
    }
    console.error("[lifecare-auth] Google OAuth callback error:", error);
    return redirectLogin("google_failed");
  }
}
