import "server-only";
import { cookies } from "next/headers";
import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";
import { ensurePlatformBootstrap } from "@/lib/data/provisioning";
import { authStore, type AuthSessionRecord } from "./store";
import { generateSessionToken, sha256 } from "./password";
import { permissionsForRole, moduleSlugsForRole } from "./permissions";
import { ROLE_LABELS } from "./roles";
import type { Viewer } from "./types";

export const SESSION_COOKIE = "lifecare_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export async function createSessionForUser(
  userId: string,
  activeOrgId: string | null,
  meta: { userAgent?: string | null; ipAddress?: string | null } = {},
): Promise<{ token: string; session: AuthSessionRecord }> {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000).toISOString();
  const session = await authStore.createSession({
    tokenHash: sha256(token),
    userId,
    activeOrgId,
    userAgent: meta.userAgent ?? null,
    ipAddress: meta.ipAddress ?? null,
    expiresAt,
  });
  return { token, session };
}

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function readSessionToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value ?? null;
}

export function requestMetaFromHeaders(headers: Headers): { userAgent: string | null; ipAddress: string | null } {
  const forwarded = headers.get("x-forwarded-for");
  return {
    userAgent: headers.get("user-agent"),
    ipAddress: forwarded ? forwarded.split(",")[0]?.trim() || null : headers.get("x-real-ip"),
  };
}

/** Core session -> Viewer resolver. Reads fresh AuthUser + Organization rows so role/status changes apply immediately. */
export async function resolveViewerByToken(token: string): Promise<Viewer | null> {
  if (!token) return null;
  await ensurePlatformBootstrap();

  const session = await authStore.getSessionByTokenHash(sha256(token));
  if (!session || session.revokedAt) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) return null;

  const user = await authStore.getUserById(session.userId);
  if (!user || user.status !== "ACTIVE") return null;

  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const orgs = (await adapter.all("Organization")).map((o) => normalizeOrganization(o));

  let activeOrgId: string | null = null;
  let activeOrgName: string | null = null;
  let activeOrgCode: string | null = null;
  if (isSuperAdmin) {
    const requested = session.activeOrgId ? orgs.find((o) => o.id === session.activeOrgId) : undefined;
    activeOrgId = requested?.id ?? null;
    activeOrgName = requested?.name ?? null;
    activeOrgCode = requested?.code ?? null;
  } else {
    const homeOrg = orgs.find((o) => o.id === user.orgId);
    if (!homeOrg || homeOrg.status !== "ACTIVE" || homeOrg.subscriptionStatus === "SUSPENDED") {
      // Tenant suspended or deactivated — block all tenant-scoped sessions immediately.
      return null;
    }
    activeOrgId = homeOrg.id;
    activeOrgName = homeOrg.name;
    activeOrgCode = homeOrg.code;
  }

  const now = Date.now();
  if (!session.lastSeenAt || now - new Date(session.lastSeenAt).getTime() > 60_000) {
    await authStore.updateSession(session.id, { lastSeenAt: new Date(now).toISOString() });
  }

  return {
    userId: user.id,
    sessionId: session.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role],
    department: user.department,
    orgId: user.orgId,
    activeOrgId,
    activeOrgName,
    activeOrgCode,
    isSuperAdmin,
    permissions: permissionsForRole(user.role),
    moduleSlugs: moduleSlugsForRole(user.role),
  };
}
