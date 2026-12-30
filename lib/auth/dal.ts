import "server-only";
import { redirect } from "next/navigation";
import { canAccessModule, hasPermission, type Permission } from "./permissions";
import { getCurrentViewerFromCookies } from "./session-reader";
import { resolveViewerByToken } from "./session";
import type { Viewer } from "./types";

export async function getCurrentViewer(): Promise<Viewer | null> {
  return getCurrentViewerFromCookies();
}

export async function getViewerFromTokenString(token: string | null): Promise<Viewer | null> {
  if (!token) return null;
  return resolveViewerByToken(token);
}

export async function requireViewer(nextPath = "/dashboard"): Promise<Viewer> {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    const sep = nextPath.includes("?") ? "&" : "?";
    redirect(`/login${nextPath ? `${sep}next=${encodeURIComponent(nextPath)}` : ""}`);
  }
  return viewer;
}

export function viewerHasPermission(viewer: Viewer, permission: Permission): boolean {
  return viewer.permissions.includes(permission) || hasPermission(viewer.role, permission);
}

export function viewerCanAccessModule(viewer: Viewer, slug: string): boolean {
  return viewer.moduleSlugs.includes(slug) || canAccessModule(viewer.role, slug);
}

export type ApiAuthResult =
  | { ok: true; viewer: Viewer }
  | { ok: false; response: Response };

export async function requireApiViewer(
  options: {
    permission?: Permission;
    anyPermissions?: readonly Permission[];
  } = {},
): Promise<ApiAuthResult> {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, message: "Authentication required. Please sign in." },
        { status: 401 },
      ),
    };
  }

  if (options.permission && !viewerHasPermission(viewer, options.permission)) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, message: `Permission denied: ${options.permission} is required for your role.` },
        { status: 403 },
      ),
    };
  }

  if (
    options.anyPermissions &&
    !options.anyPermissions.some((p) => viewerHasPermission(viewer, p))
  ) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, message: "You do not have permission to perform this action." },
        { status: 403 },
      ),
    };
  }

  return { ok: true, viewer };
}
