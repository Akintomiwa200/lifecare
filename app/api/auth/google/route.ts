import { NextResponse } from "next/server";
import {
  buildGoogleAuthorizationUrl,
  createGoogleOAuthTransaction,
  isGoogleOAuthConfigured,
  resolveAppOrigin,
  resolveGoogleRedirectUri,
  setGoogleOAuthCookie,
} from "@/lib/auth/google";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const nextParam = url.searchParams.get("next");
  const origin = resolveAppOrigin(request.url);

  if (!isGoogleOAuthConfigured()) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("error", "google_not_configured");
    if (nextParam) loginUrl.searchParams.set("next", nextParam);
    return NextResponse.redirect(loginUrl);
  }

  const redirectUri = resolveGoogleRedirectUri(request.url);
  const { tx, codeChallenge } = createGoogleOAuthTransaction(nextParam, redirectUri);
  await setGoogleOAuthCookie(tx);

  const authUrl = buildGoogleAuthorizationUrl({
    redirectUri,
    state: tx.state,
    codeChallenge,
    nonce: tx.nonce,
  });

  return NextResponse.redirect(authUrl);
}
