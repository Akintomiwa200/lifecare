import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { safeRedirectPath } from "./format";

export const GOOGLE_OAUTH_COOKIE = "lifecare_google_oauth";
const OAUTH_COOKIE_MAX_AGE_SECONDS = 10 * 60;

export type GoogleOAuthState = {
  state: string;
  codeVerifier: string;
  nonce: string;
  nextPath: string;
  redirectUri: string;
};

export type GoogleProfile = {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
};

function googleClientId(): string {
  return process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
}

function googleClientSecret(): string {
  return process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(googleClientId() && googleClientSecret());
}

export function resolveGoogleRedirectUri(requestUrl: string): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (configured) return configured;
  const origin = new URL(requestUrl).origin;
  return `${origin}/api/auth/google/callback`;
}

export function resolveAppOrigin(requestUrl: string): string {
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && process.env.NODE_ENV === "production") {
    return appUrl.replace(/\/$/, "");
  }
  return new URL(requestUrl).origin;
}

export function createGoogleOAuthTransaction(nextRaw: string | null, redirectUri: string): {
  tx: GoogleOAuthState;
  codeChallenge: string;
} {
  const state = randomBytes(24).toString("base64url");
  const codeVerifier = randomBytes(48).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  const nextPath = safeRedirectPath(nextRaw ?? undefined, "/dashboard");
  return {
    tx: { state, codeVerifier, nonce, nextPath, redirectUri },
    codeChallenge,
  };
}

export function buildGoogleAuthorizationUrl(params: {
  redirectUri: string;
  state: string;
  codeChallenge: string;
  nonce: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", googleClientId());
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("nonce", params.nonce);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export async function setGoogleOAuthCookie(tx: GoogleOAuthState): Promise<void> {
  const jar = await cookies();
  jar.set(GOOGLE_OAUTH_COOKIE, JSON.stringify(tx), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OAUTH_COOKIE_MAX_AGE_SECONDS,
  });
}

export async function readGoogleOAuthCookie(): Promise<GoogleOAuthState | null> {
  const jar = await cookies();
  const raw = jar.get(GOOGLE_OAUTH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GoogleOAuthState>;
    if (
      typeof parsed.state === "string" &&
      typeof parsed.codeVerifier === "string" &&
      typeof parsed.nonce === "string" &&
      typeof parsed.nextPath === "string" &&
      typeof parsed.redirectUri === "string"
    ) {
      return parsed as GoogleOAuthState;
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearGoogleOAuthCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(GOOGLE_OAUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function statesMatch(expected: string, received: string): boolean {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Exchanges an authorization code with Google using PKCE and validates identity claims. */
export async function exchangeGoogleCodeForProfile(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
  expectedNonce: string;
}): Promise<GoogleProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.code,
      client_id: googleClientId(),
      client_secret: googleClientSecret(),
      redirect_uri: params.redirectUri,
      grant_type: "authorization_code",
      code_verifier: params.codeVerifier,
    }),
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    throw new Error("Google token exchange failed.");
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    id_token?: string;
  };

  if (!tokenData.access_token || !tokenData.id_token) {
    throw new Error("Google did not return expected OAuth tokens.");
  }

  // Since id_token comes directly from Google's token endpoint over TLS, verify audience & nonce.
  const idClaims = decodeJwtPayload(tokenData.id_token);
  if (
    !idClaims ||
    idClaims.aud !== googleClientId() ||
    idClaims.nonce !== params.expectedNonce ||
    (idClaims.iss !== "https://accounts.google.com" && idClaims.iss !== "accounts.google.com")
  ) {
    throw new Error("Google ID token claims verification failed.");
  }

  // Fetch canonical profile from Google's OIDC userinfo endpoint.
  const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
    cache: "no-store",
  });
  if (!profileRes.ok) {
    throw new Error("Failed to read Google user profile.");
  }

  const profile = (await profileRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (!profile.sub || !profile.email) {
    throw new Error("Google profile is missing required email.");
  }

  return {
    sub: profile.sub,
    email: profile.email,
    emailVerified: profile.email_verified === true,
    name: profile.name?.trim() || profile.email.split("@")[0] || "Lifecare User",
    picture: profile.picture,
  };
}
